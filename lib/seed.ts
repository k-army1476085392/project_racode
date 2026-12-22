import type { LinkItem, Note } from "@/lib/notes"
import type { Project, ProjectInput } from "@/lib/projects"
import type { DataStore } from "@/lib/store"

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
  {
    key: "cinderella-motion",
    version: 1,
    project: {
      name: "신데렐라 인터랙티브 동화: 모션 인식 (CinderellaMotion)",
      status: "active",
      priority: "medium",
      // 인식 모듈과 Unity용 폴더는 나왔고, 실제 Unity 빌드 확인과 장면 연결이 남음 (어림값)
      progress: 60,
      tags: ["팀프로젝트", "Unity", "모션인식"],
      notes: [
        "웹캠 앞에서 하는 몸짓을 읽어 Unity에 \"동작 이벤트\"로 넘겨 주는 모듈.",
        "팀 프로젝트(신데렐라 인터랙티브 동화)에서 모션 인식 부분 담당. 캐릭터·화면 연출은 담당이 아님.",
        "결과물 CinderellaMotion-unity.zip 의 README와 진행기록(2026-12-22) 기준.",
        "",
        "■ 현재 상태 (2026-12-22, 인식 모듈 1.4.0)",
        "네 동작의 인식 모듈과 Unity에 넣는 폴더(CinderellaMotion)까지 만듦.",
        "실제 Unity 에디터 컴파일과 WebGL 빌드는 아직 확인하지 못함.",
        "",
        "■ 동작 네 가지",
        "- magic 마법: 한 손을 높이 들고 0.4초쯤 멈추기 → 요정 대모의 마법",
        "- clean 청소: 가슴 높이에서 손을 좌우로 문지르기 → 바닥 청소",
        "- dance 춤: 두 팔을 벌리고 좌우로 흔들기, 또는 두 팔을 번갈아 올렸다 내리기 → 무도회",
        "- run 달리기: 달리듯 두 팔을 번갈아 빠르게 흔들기 → 12시에 달려 나가기",
        "양쪽 어깨가 화면에 보여야 하고 한 번에 한 사람만. 장면마다 필요한 동작만 켜기",
        "(춤과 달리기를 함께 켜면 팔꿈치를 벌린 달리기가 춤으로 세어짐).",
        "",
        "■ 방식·기술",
        "Unity 6.3 WebGL 빌드. 브라우저에서 MediaPipe가 인식하고 Unity는 결과만 받음.",
        "영상은 브라우저 안에서만 처리하고 저장·전송하지 않음. 실행 시 인터넷 필요(모델 약 20MB).",
        "구성: Scripts/MotionInput.cs, Scripts/MotionInputDemo.cs, Plugins/WebGL/CinderellaMotion.jslib,",
        "Resources/CinderellaMotionJs.txt(인식 모듈). 에디터에서는 숫자 키 1~4로 동작을 흉내 냄.",
        "",
        "■ 확인된 것",
        "- 동작 판정 로직: 가짜 움직임 207가지 검사",
        "- 실제 영상에서 뽑은 관절 위치로 44가지 검사",
        "- 인식 모듈·테스트 페이지, 브라우저와 Unity를 잇는 부분, C# 스크립트(가짜 UnityEngine으로 컴파일)",
        "- 실제 MediaPipe 모델로 한 컴퓨터에서 인식이 도는 것",
        "- 춤·달리기: 직접 한 동작 기록 세 개로 1.4.0에서 인식 확인 (웹캠으로 다시 해 본 결과는 아직 없음)",
        "",
        "■ 바뀐 내용 (모두 2026-12-22)",
        "1.0.0 처음 만든 판",
        "1.1.0 카메라 가까이 앉으면 달리기·춤이 인식되지 않던 문제 고침, 인식 안 되는 까닭(hint) 추가",
        "1.2.0 팔꿈치를 굽혀 손을 세운 춤 자세 인정, 그 자세가 마법으로 잘못 발동하던 것 고침",
        "1.3.0 두 팔을 번갈아 올렸다 내리는 것도 춤으로 셈",
        "1.4.0 달리기를 두 손 높이가 엇바뀌는 것으로 판정",
        "",
        "■ 다음 할 일",
        "1) 크롬 테스트 페이지에서 책상 앞에 앉아 달리기·춤 다시 해 보기",
        "2) 팀 Unity 프로젝트의 Assets에 폴더를 넣고 에디터와 WebGL 빌드에서 확인",
        "3) 팀과 장면별로 쓸 동작 정하기",
        "4) 멀리 섰을 때, 다른 조명, 여러 사람, 아이들 테스트",
        "5) 발표 장소에 인터넷이 없을 경우 대비 (모델을 빌드에 같이 넣기, 아직 안 함)",
      ].join("\n"),
    },
  },
]

const SEEDED_KEY = "project-dashboard:seeded"

/** 기기에 넣은 기본 항목의 key → version. */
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
}[] = [
  {
    key: "link-mediapipe-pose-docs",
    project: "cinderella-motion",
    title: "MediaPipe 몸 인식 문서 (Pose Landmarker)",
    url: "https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker",
    memo: "모션 인식에 쓰는 몸 인식 모델의 공식 문서",
  },
  {
    key: "link-mediapipe-pose-demo",
    project: "cinderella-motion",
    title: "몸 인식 체험 데모",
    url: "https://google-ai-edge.github.io/mediapipe-samples-web/#/vision/pose_landmarker",
    memo: "",
  },
  {
    key: "link-mediapipe-hand-demo",
    project: "cinderella-motion",
    title: "손 인식 체험 데모",
    url: "https://google-ai-edge.github.io/mediapipe-samples-web/#/vision/hand_landmarker",
    memo: "",
  },
  {
    key: "link-mediapipe-gesture-demo",
    project: "cinderella-motion",
    title: "손 모양 인식 체험 데모",
    url: "https://google-ai-edge.github.io/mediapipe-samples-web/#/vision/gesture_recognizer",
    memo: "손가락 모양 동작을 넣으려면 이 모델이 필요",
  },
  {
    key: "link-unity-jslib",
    project: "cinderella-motion",
    title: "Unity: C#에서 자바스크립트 부르기 (jslib)",
    url: "https://docs.unity3d.com/Manual/web-interacting-browser-js-to-unity.html",
    memo: "브라우저와 Unity를 잇는 부분",
  },
  {
    key: "link-unity-web-deploy",
    project: "cinderella-motion",
    title: "Unity: Web 빌드 올리기 (압축 설정)",
    url: "https://docs.unity.com/en-us/engine/6000.3/manual/platform-specific/webgl/building-distribution/deploying",
    memo: "간단한 서버에서 열 때 Compression Format 설정 참고",
  },
]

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
  const seeded = readSeeded()
  const markSeeded = (key: string, version: number) => {
    seeded[key] = version
    window.localStorage.setItem(SEEDED_KEY, JSON.stringify(seeded))
  }

  for (const seed of SEEDS) {
    const applied = seeded[seed.key] ?? 0
    if (applied >= seed.version) continue

    const existing = projects.find((p) => p.name === seed.project.name)
    if (existing) {
      const updated = await store.projects.update(existing.id, seed.project)
      projects = projects.map((p) => (p.id === updated.id ? updated : p))
    } else if (applied === 0) {
      projects = [await store.projects.create(seed.project), ...projects]
    }
    markSeeded(seed.key, seed.version)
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
    markSeeded(seed.key, 1)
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
