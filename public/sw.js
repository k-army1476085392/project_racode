// 앱을 닫아 두어도 브라우저가 대신 실행해 주는 서비스 워커.
// 인터넷이 끊긴 채로 앱을 열면 안내 화면(offline.html)을 보여 주고, 마감 알림을 띄웁니다.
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
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)))
})

/** 남은 날은 알림을 받은 날에 셉니다. 폰이 꺼져 있어 하루 늦게 받아도 틀린 말이 보이지 않습니다. */
function dueTitle(dueDate) {
  const now = new Date()
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const days = Math.round((Date.parse(dueDate) - today) / 86_400_000)
  if (days < 0) return "마감일이 지났습니다"
  if (days === 0) return "오늘이 마감일입니다"
  if (days === 1) return "내일이 마감일입니다"
  if (days === 7) return "마감까지 일주일 남았습니다"
  if (days === 30) return "마감까지 한 달 남았습니다"
  return `마감까지 ${days}일 남았습니다`
}

// 서버(lib/server/push.ts)가 보낸 알림을 띄웁니다.
self.addEventListener("push", (event) => {
  const { title, dueDate, body, tag } = event.data.json()
  event.waitUntil(
    self.registration.showNotification(title ?? dueTitle(dueDate), {
      body,
      tag,
      renotify: true, // 같은 프로젝트의 지난 알림이 남아 있어도 다시 소리를 냅니다.
      icon: "/icons/icon-v2-192.png",
      badge: "/icons/badge-96.png",
    })
  )
})

// 알림을 누르면 열려 있는 앱으로 가고, 없으면 새로 엽니다.
self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windows) =>
        windows.length > 0 ? windows[0].focus() : self.clients.openWindow("/")
      )
  )
})
