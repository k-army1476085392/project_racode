import type { LinkItem, Note } from "@/lib/notes"
import type { Project, ProjectInput } from "@/lib/projects"
import type { DataStore } from "@/lib/store"

/**
 * 앱에 미리 넣어 두는 프로젝트. 지금은 비어 있습니다.
 * (누구나 열 수 있는 주소로 배포하므로, 개인 기록은 코드에 두지 않고 저장 파일에만 둡니다.)
 * 저장하는 곳마다 한 번만 추가되고, 추가된 뒤에는 화면에서 자유롭게 고치거나 지울 수 있습니다.
 * 내용을 바꾸면 version 을 올리세요. 예전 판이 들어 있고 같은 이름의 프로젝트가 남아 있으면
 * 새 내용으로 한 번 덮어씁니다 (지운 곳에서는 다시 만들지 않습니다).
 */
const SEEDS: { key: string; version: number; project: ProjectInput }[] = []

/**
 * 미리 넣어 두는 참고 자료. 기기마다 한 번만 추가됩니다.
 * project 는 위 SEEDS 의 key 이고, 그 프로젝트가 있으면 거기에 묶습니다.
 */
const LINK_SEEDS: {
  key: string
  project: string
  title: string
  url: string
  memo: string
}[] = []

export type AppData = {
  projects: Project[]
  notes: Note[]
  links: LinkItem[]
}

async function load(store: DataStore): Promise<AppData> {
  const [loadedProjects, notes, loadedLinks] = await Promise.all([
    store.projects.list(),
    store.notes.list(),
    store.links.list(),
  ])
  let projects = loadedProjects
  let links = loadedLinks
  const seeded = await store.seeded.get()
  const markSeeded = async (key: string, version: number) => {
    seeded[key] = version
    await store.seeded.set(seeded)
  }

  for (const seed of SEEDS) {
    const applied = seeded[seed.key] ?? 0
    if (applied >= seed.version) continue

    const existing = projects.find((p) => p.name === seed.project.name)
    if (applied === 0) {
      // 처음: 같은 이름이 이미 있으면(다른 기기에서 넣은 것) 그대로 둡니다.
      if (!existing) {
        projects = [await store.projects.create(seed.project), ...projects]
      }
    } else if (existing) {
      // 예전 판이 들어 있던 곳: 새 내용으로 한 번 덮어씁니다.
      const updated = await store.projects.update(existing.id, seed.project)
      projects = projects.map((p) => (p.id === updated.id ? updated : p))
    }
    await markSeeded(seed.key, seed.version)
  }

  for (const seed of LINK_SEEDS) {
    if (seeded[seed.key]) continue
    if (!links.some((link) => link.url === seed.url)) {
      const projectName = SEEDS.find((s) => s.key === seed.project)?.project
        .name
      const project = projects.find((p) => p.name === projectName)
      const created = await store.links.create({
        project_id: project?.id ?? null,
        title: seed.title,
        url: seed.url,
        memo: seed.memo,
      })
      links = [...links, created]
    }
    await markSeeded(seed.key, 1)
  }

  return { projects, notes, links }
}

// 개발 모드에서는 화면이 두 번 연달아 불러오므로, 진행 중인 요청을 함께 씁니다.
const inFlight = new WeakMap<DataStore, Promise<AppData>>()

/** 모든 기록을 불러오고, 아직 넣지 않은 기본 항목이 있으면 추가합니다. */
export function loadAll(store: DataStore): Promise<AppData> {
  let pending = inFlight.get(store)
  if (!pending) {
    pending = load(store).finally(() => inFlight.delete(store))
    inFlight.set(store, pending)
  }
  return pending
}
