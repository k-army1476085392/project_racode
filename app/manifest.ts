import type { MetadataRoute } from "next"

/** 휴대폰 홈 화면에 앱으로 설치할 때 쓰는 이름, 아이콘, 색. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "프로젝트 노트",
    short_name: "프로젝트 노트",
    description:
      "프로젝트 현황을 관리하고, 배운 것과 참고 자료를 기록하는 엔지니어링 노트입니다.",
    lang: "ko",
    start_url: "/",
    scope: "/",
    // 주소창 없이 앱처럼 엽니다.
    display: "standalone",
    // 앱이 열리는 동안 보이는 화면. 아이콘 배경과 같은 색입니다.
    background_color: "#171717",
    theme_color: "#171717",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      // 안드로이드가 동그라미 등으로 잘라 쓰는 아이콘
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  }
}
