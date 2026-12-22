import type { Project, ProjectInput } from "@/lib/projects"
import type { ProjectStore } from "@/lib/store"

/**
 * 앱에 미리 넣어 두는 프로젝트.
 * 기기마다 한 번만 추가되고, 추가된 뒤에는 화면에서 자유롭게 고치거나 지울 수 있습니다.
 * 내용을 바꾸면 version 을 올리세요. 같은 이름의 프로젝트가 남아 있는 기기에서
 * 새 내용으로 한 번 덮어씁니다 (지운 기기에서는 다시 만들지 않습니다).
 */
const SEEDS: { key: string; version: number; project: ProjectInput }[] = [
  {
    key: "sleep-habit-tips",
    version: 2,
    project: {
      name: "나에게 맞는 잠 습관 팁 추천 웹페이지",
      status: "active",
      priority: "medium",
      // 6주 일정 중 5주차(통합·테스트)까지의 산출물이 나옴
      progress: 83,
      tags: ["개인프로젝트", "디지털헬스케어", "수면"],
      notes: [
        "쉬운 질문 5개에 답하면 나에게 맞는 잠 습관 팁을 골라 주는 웹페이지.",
        "개인별 개발계획서(2026-12-14)와 테스트 기록표(2026-12-21) 기준.",
        "",
        "■ 현재 상태 (2026-12-21)",
        "질문 화면·결과 화면·안내 문구 구현을 마치고 통합 테스트까지 통과.",
        "남은 일: 6주차 수정·발표 준비 (발표 자료, 시연 영상), GitHub에 소스코드 올리기.",
        "",
        "■ 테스트 결과 — 성과 목표 5개 모두 통과",
        "- 팁 추천 정확도: 32 / 32 (100%)",
        "- 결과 화면 표시 시간: 가장 느린 것 0.019초 (목표 1초 이내, 서버 응답 시간 기준)",
        "- 근거 자료가 확인된 팁: 10 / 10 (100%)",
        "- 같은 답에 같은 결과: 32 / 32, 조합마다 3회",
        "- 질문 시작부터 결과까지: 6.3초 (목표 1분 이내, 초시계로 1회 잼)",
        "그 밖의 자동 확인 5개도 통과: 출처가 붙은 팁 160/160, 참고용 안내 문구 32/32,",
        "칭찬 문구 32/32, 돌아가는 링크 63/63, 없는 주소 처리 6/6.",
        "일부러 고장을 넣은 복사본 4개도 테스트가 모두 실패로 잡아냄.",
        "실행: 2026-12-21 15:53, Windows 11, Python 3.15.2. 다시 실행: python test_app.py",
        "결과 파일: sleep-tips 폴더의 test-result.md",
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
        "[완료] 1주 요구사항 분석·자료 조사 → 질문·팁 목록",
        "[완료] 2주 개발 환경 구축 → 첫 화면",
        "[완료] 3주 기능 구현 ① 질문 화면",
        "[완료] 4주 기능 구현 ② 팁 추천 결과 화면",
        "[완료] 5주 통합·테스트 (답 조합 32가지 모두 확인) → 테스트 기록표",
        "[남음] 6주 수정·발표 준비 → 발표 자료, 시연 영상",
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

/** 기기에 넣은 기본 프로젝트의 key → version. */
function readSeeded(): Record<string, number> {
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(SEEDED_KEY) ?? "{}"
    )
    // 예전 형식(key 배열)은 모두 version 1 로 봅니다.
    if (Array.isArray(parsed)) {
      return Object.fromEntries(parsed.map((key) => [String(key), 1]))
    }
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, number>)
      : {}
  } catch {
    return {}
  }
}

async function load(store: ProjectStore): Promise<Project[]> {
  let projects = await store.list()
  const seeded = readSeeded()

  for (const seed of SEEDS) {
    const applied = seeded[seed.key] ?? 0
    if (applied >= seed.version) continue

    const existing = projects.find((p) => p.name === seed.project.name)
    if (existing) {
      const updated = await store.update(existing.id, seed.project)
      projects = projects.map((p) => (p.id === updated.id ? updated : p))
    } else if (applied === 0) {
      projects = [await store.create(seed.project), ...projects]
    }

    seeded[seed.key] = seed.version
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
