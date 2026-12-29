"use client"

import * as React from "react"

/** 인터넷이 끊겼을 때 안내 화면을 보여 주는 서비스 워커(public/sw.js)를 켭니다. */
export function ServiceWorker() {
  React.useEffect(() => {
    // 개발 서버에서는 켜지 않습니다. 고친 화면이 안 보이는 일을 막기 위해서입니다.
    if (process.env.NODE_ENV !== "production") return
    if (!("serviceWorker" in navigator)) return
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      // 등록하지 못해도 앱은 그대로 쓸 수 있습니다.
      .catch(() => undefined)
  }, [])

  return null
}
