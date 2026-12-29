import type { SupabaseClient } from "@supabase/supabase-js"

import type { LinkInput, LinkItem, Note, NoteInput } from "@/lib/notes"
import type { Project, ProjectInput } from "@/lib/projects"

type Row = { id: string; created_at: string; updated_at: string }

/** 한 종류의 기록(프로젝트, 노트, 참고 자료)을 읽고 쓰는 방법. */
export interface Collection<T extends Row, I> {
  list(): Promise<T[]>
  create(input: I): Promise<T>
  update(id: string, input: I): Promise<T>
  remove(id: string): Promise<void>
}

/** 미리 넣어 두는 항목 중 무엇을 이미 넣었는지 (key → version). */
export type SeededMap = Record<string, number>

export interface DataStore {
  projects: Collection<Project, ProjectInput>
  notes: Collection<Note, NoteInput>
  links: Collection<LinkItem, LinkInput>
  seeded: {
    get(): Promise<SeededMap>
    set(map: SeededMap): Promise<void>
  }
}

// ---------------------------------------------------------------------------
// 브라우저 저장소 (Supabase 설정 전 임시 모드)
// ---------------------------------------------------------------------------

function readLocal<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? (parsed as T[]) : []
  } catch {
    return []
  }
}

function writeLocal<T>(key: string, rows: T[]) {
  window.localStorage.setItem(key, JSON.stringify(rows))
}

function createLocalCollection<T extends Row, I>(key: string): Collection<T, I> {
  return {
    async list() {
      return readLocal<T>(key)
    },
    async create(input) {
      const now = new Date().toISOString()
      const row = {
        ...input,
        id: crypto.randomUUID(),
        created_at: now,
        updated_at: now,
      } as unknown as T
      writeLocal(key, [row, ...readLocal<T>(key)])
      return row
    },
    async update(id, input) {
      const rows = readLocal<T>(key)
      const existing = rows.find((row) => row.id === id)
      if (!existing) throw new Error("항목을 찾을 수 없습니다.")
      const updated = {
        ...existing,
        ...input,
        updated_at: new Date().toISOString(),
      }
      writeLocal(
        key,
        rows.map((row) => (row.id === id ? updated : row))
      )
      return updated
    },
    async remove(id) {
      writeLocal(
        key,
        readLocal<T>(key).filter((row) => row.id !== id)
      )
    },
  }
}

const LOCAL_KEYS = {
  projects: "project-dashboard:projects",
  notes: "project-dashboard:notes",
  links: "project-dashboard:links",
  seeded: "project-dashboard:seeded",
}

/** 이 브라우저에 적어 둔 "이미 넣은 기본 항목" 기록. */
const localSeeded: DataStore["seeded"] = {
  async get() {
    try {
      const parsed: unknown = JSON.parse(
        window.localStorage.getItem(LOCAL_KEYS.seeded) ?? "{}"
      )
      // 예전 형식(key 배열)은 모두 version 1 로 봅니다.
      if (Array.isArray(parsed)) {
        return Object.fromEntries(parsed.map((key) => [String(key), 1]))
      }
      return parsed && typeof parsed === "object" ? (parsed as SeededMap) : {}
    } catch {
      return {}
    }
  },
  async set(map) {
    window.localStorage.setItem(LOCAL_KEYS.seeded, JSON.stringify(map))
  },
}

function detachLocal(key: string, projectId: string) {
  const rows = readLocal<{ project_id: string | null }>(key)
  writeLocal(
    key,
    rows.map((row) =>
      row.project_id === projectId ? { ...row, project_id: null } : row
    )
  )
}

const localProjects = createLocalCollection<Project, ProjectInput>(
  LOCAL_KEYS.projects
)

export const localStore: DataStore = {
  projects: {
    ...localProjects,
    // 프로젝트를 지워도 노트와 참고 자료는 남기고, 묶음만 풉니다 (클라우드와 같은 동작).
    async remove(id) {
      await localProjects.remove(id)
      detachLocal(LOCAL_KEYS.notes, id)
      detachLocal(LOCAL_KEYS.links, id)
    },
  },
  notes: createLocalCollection<Note, NoteInput>(LOCAL_KEYS.notes),
  links: createLocalCollection<LinkItem, LinkInput>(LOCAL_KEYS.links),
  seeded: localSeeded,
}

// ---------------------------------------------------------------------------
// Supabase (클라우드)
// ---------------------------------------------------------------------------

function createSupabaseCollection<T extends Row, I extends object>(
  client: SupabaseClient,
  table: string,
  columns: string
): Collection<T, I> {
  // 앱에는 새 칸이 생겼는데 데이터베이스에는 아직 없을 때 알아볼 수 있는 말로 알립니다.
  const toError = (error: { code?: string; message: string }) =>
    new Error(
      error.code === "PGRST204"
        ? "데이터베이스에 새 칸이 아직 없습니다. supabase/schema.sql 을 SQL Editor 에서 다시 실행해 주세요."
        : error.message
    )
  return {
    async list() {
      const { data, error } = await client
        .from(table)
        .select(columns)
        .order("updated_at", { ascending: false })
      if (error) throw new Error(error.message)
      return data as unknown as T[]
    },
    async create(input) {
      const { data, error } = await client
        .from(table)
        .insert(input)
        .select(columns)
        .single()
      if (error) throw toError(error)
      return data as unknown as T
    },
    async update(id, input) {
      const { data, error } = await client
        .from(table)
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select(columns)
        .single()
      if (error) throw toError(error)
      return data as unknown as T
    },
    async remove(id) {
      const { error } = await client.from(table).delete().eq("id", id)
      if (error) throw new Error(error.message)
    },
  }
}

export function createSupabaseStore(client: SupabaseClient): DataStore {
  return {
    projects: createSupabaseCollection<Project, ProjectInput>(
      client,
      "projects",
      // 칸 이름을 적지 않고 모두 읽습니다. 새 칸을 데이터베이스에 아직 더하지 않았어도 기록은 보이게 하려는 것입니다.
      "*"
    ),
    notes: createSupabaseCollection<Note, NoteInput>(
      client,
      "notes",
      "id, project_id, kind, title, body, date, created_at, updated_at"
    ),
    links: createSupabaseCollection<LinkItem, LinkInput>(
      client,
      "links",
      "id, project_id, title, url, memo, created_at, updated_at"
    ),
    seeded: localSeeded,
  }
}
