import type { Project, ProjectInput } from "@/lib/projects"
import type { ProjectStore } from "@/lib/store"

/**
 * 앱에 미리 넣어 두는 프로젝트.
 * 기기마다 한 번만 추가되고, 같은 이름의 프로젝트가 이미 있으면 건너뜁니다.
 * 추가된 뒤에는 화면에서 자유롭게 고치거나 지울 수 있습니다.
 */
const SEEDS: { key: string; project: ProjectInput }[] = [
  {
    key: "sleep-habit-tips",
    project: {
      name: "나에게 맞는 잠 습관 팁 추천 웹페이지",
      status: "planned",
      priority: "medium",
      progress: 0,
      tags: ["개인프로젝트", "디지털헬스케어", "수면"],
      notes: [
        "쉬운 질문 5개에 답하면 나에게 맞는 잠 습관 팁을 골라 주는 웹페이지.",
        "청년혁신아카데미 디지털헬스케어 개인별 개발계획서(2026-12-14 작성) 기준.",
        "",
        "■ 담당: 앱·UI (질문 화면, 결과 화면), 잠 습관 팁 내용 정리",
        "",
        "■ 핵심 기능",
        "1) 질문 화면 — 잠 습관 질문 5개를 하나씩 보여 주고 답을 고름 (우선순위 상)",
        "2) 팁 추천 결과 화면 — 준비한 팁 10개 중 답에 맞는 것을 보여 줌 (상)",
        "3) 안내 문구·화면 정리 — \"참고용이며 진단이 아님\" 안내, 휴대폰에서도 보기 편하게 (중)",
        "",
        "■ 기술: HTML, CSS, Python(기본 기능만) / Claude 바이브코딩 / VS Code, 크롬 / GitHub",
        "■ 데이터: 선택형 답만 사용. 개인정보를 묻지 않고 저장·전송하지 않음. 웰니스(비의료).",
        "",
        "■ 일정 (6주)",
        "1주 요구사항 분석·자료 조사 → 질문·팁 목록",
        "2주 개발 환경 구축 → 첫 화면",
        "3주 기능 구현 ① 질문 화면",
        "4주 기능 구현 ② 팁 추천 결과 화면",
        "5주 통합·테스트 (답 조합 32가지 모두 확인) → 테스트 기록표",
        "6주 수정·발표 준비 → 발표 자료, 시연 영상",
        "",
        "■ 성과 목표",
        "- 팁 추천 정확도 100% (답 조합 32가지 확인)",
        "- 결과 화면 표시 1초 이내",
        "- 근거 자료가 확인된 팁 비율 100% (공공기관·학회 자료와 대조)",
        "- 같은 답에 같은 결과 100% (3회 반복)",
        "- 질문 시작부터 결과까지 1분 이내",
        "",
        "■ 위험과 대응",
        "- 개발이 처음이라 늦어질 수 있음 → 기능을 3개로 줄이고 한 단계씩 확인",
        "- 팁이 정확하지 않을 수 있음 → 공공기관·학회 자료만 참고, 출처 표시",
        "- 진단처럼 받아들일 수 있음 → 참고용 안내, 문제가 계속되면 병원 상담 안내",
      ].join("\n"),
    },
  },
]

const SEEDED_KEY = "project-dashboard:seeded"

function readSeeded(): string[] {
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(SEEDED_KEY) ?? "[]"
    )
    return Array.isArray(parsed) ? (parsed as string[]) : []
  } catch {
    return []
  }
}

async function load(store: ProjectStore): Promise<Project[]> {
  let projects = await store.list()
  const seeded = readSeeded()

  for (const seed of SEEDS) {
    if (seeded.includes(seed.key)) continue
    if (!projects.some((p) => p.name === seed.project.name)) {
      projects = [await store.create(seed.project), ...projects]
    }
    seeded.push(seed.key)
    window.localStorage.setItem(SEEDED_KEY, JSON.stringify(seeded))
  }

  return projects
}

// 개발 모드에서는 화면이 두 번 연달아 불러오므로, 진행 중인 요청을 함께 씁니다.
const inFlight = new WeakMap<ProjectStore, Promise<Project[]>>()

/** 프로젝트 목록을 불러오고, 아직 넣지 않은 기본 프로젝트가 있으면 추가합니다. */
export function loadProjects(store: ProjectStore): Promise<Project[]> {
  let pending = inFlight.get(store)
  if (!pending) {
    pending = load(store).finally(() => inFlight.delete(store))
    inFlight.set(store, pending)
  }
  return pending
}
