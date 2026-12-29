// 인터넷이 끊긴 채로 앱을 열면 안내 화면(offline.html)을 보여 주는 서비스 워커.
// 기록이나 앱 파일은 기기에 저장해 두지 않습니다. 그래서 사이트를 새로 배포하면 바로 새 화면이 열립니다.

const CACHE = "offline-v1" // offline.html 을 고치면 숫자를 올리세요.
const OFFLINE_URL = "/offline.html"

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("offline-") && key !== CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener("fetch", (event) => {
  // 화면을 여는 요청만 다룹니다. 로그인과 기록 요청은 건드리지 않습니다.
  if (event.request.mode !== "navigate") return
  event.respondWith(
    fetch(event.request).catch(() => caches.match(OFFLINE_URL))
  )
})
