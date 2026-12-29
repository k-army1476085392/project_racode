import type { SupabaseClient } from "@supabase/supabase-js"

import { isPushService } from "@/lib/reminders"

// 이 기기에서 알림을 켜고 끄는 일. 브라우저에서만 씁니다.

export type PushStatus =
  | "on"
  | "off"
  /** 브라우저나 폰 설정에서 이 앱의 알림을 막아 둔 상태 */
  | "blocked"
  /** 아이폰·아이패드: 홈 화면에 추가한 앱에서만 알림을 켤 수 있음 */
  | "install-first"
  | "unsupported"

/** 알림을 켠 기기라는 표시. 켤 때 쓴 서버의 공개 열쇠를 적어 둡니다. */
const REGISTERED_KEY = "project-dashboard:push"

export async function pushStatus(): Promise<PushStatus> {
  if (
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    // 아이패드는 자신을 맥이라고 소개하므로 손가락으로 쓰는지도 봅니다.
    const isApplePhone =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
    return isApplePhone ? "install-first" : "unsupported"
  }
  if (Notification.permission === "denied") return "blocked"
  if (Notification.permission !== "granted") return "off"
  try {
    return (await currentSubscription()) ? "on" : "off"
  } catch {
    return "unsupported" // 사생활 보호 창처럼 서비스 워커를 막아 둔 곳
  }
}

async function currentSubscription() {
  const registration = await navigator.serviceWorker?.getRegistration()
  return (await registration?.pushManager?.getSubscription()) ?? null
}

/** 서버의 응답을 읽습니다. 오류면 서버가 알려 준 말을 던집니다. */
async function readJson<T>(response: Response): Promise<T> {
  const body = (await response.json().catch(() => ({}))) as {
    message?: string
  }
  if (!response.ok) {
    throw new Error(
      body.message ?? "서버가 응답하지 않습니다. 잠시 뒤 다시 시도해 주세요."
    )
  }
  return body as T
}

export async function enablePush(client: SupabaseClient) {
  // 사파리는 단추를 누른 바로 그때만 허용을 물어볼 수 있으므로 가장 먼저 부릅니다.
  if ((await Notification.requestPermission()) !== "granted") {
    throw new Error("알림을 허용해야 켤 수 있습니다.")
  }
  await register(client)
}

/** 알림을 켠 기기면, 등록이 풀리지 않았는지 다시 확인합니다. 앱을 열 때마다 부릅니다. */
export async function keepPushAlive(client: SupabaseClient) {
  if (
    window.localStorage.getItem(REGISTERED_KEY) &&
    Notification.permission === "granted"
  ) {
    await register(client)
  }
}

/** 이 기기를 브라우저 회사의 알림 서버에 등록하고, 받은 주소를 데이터베이스에 적습니다. */
async function register(client: SupabaseClient) {
  const { key } = await readJson<{ key: string }>(await fetch("/api/push/key"))
  if (!(await navigator.serviceWorker.getRegistration())) {
    throw new Error("앱을 새로 고침한 뒤 다시 시도해 주세요.")
  }
  const { pushManager } = await navigator.serviceWorker.ready
  const subscribe = () =>
    pushManager
      .subscribe({ userVisibleOnly: true, applicationServerKey: key })
      .catch(() => {
        throw new Error(
          "이 브라우저가 알림 서버에 연결하지 못했습니다. 크롬이나 엣지에서 다시 시도해 주세요."
        )
      })
  const save = async (subscription: PushSubscription) => {
    const { endpoint, keys } = subscription.toJSON()
    const { error } = await client
      .from("push_subscriptions")
      .upsert({ endpoint, p256dh: keys?.p256dh, auth: keys?.auth })
    return error
  }

  let subscription = await pushManager.getSubscription()
  if (subscription && window.localStorage.getItem(REGISTERED_KEY) !== key) {
    // 서버의 열쇠가 바뀌었으면 옛 등록으로는 알림을 받을 수 없습니다.
    await subscription.unsubscribe()
    subscription = null
  }
  subscription ??= await subscribe()
  if (!isPushService(subscription.endpoint)) {
    await subscription.unsubscribe()
    throw new Error(
      "이 브라우저의 알림 서버는 지원하지 않습니다. 크롬이나 엣지에서 다시 시도해 주세요."
    )
  }

  let error = await save(subscription)
  if (error?.code === "42501") {
    // 이 기기에 다른 계정의 등록이 남아 있으면 새 주소를 받아 등록합니다.
    await subscription.unsubscribe()
    error = await save(await subscribe())
  }
  if (error) throw error
  window.localStorage.setItem(REGISTERED_KEY, key)
}

export async function disablePush(client: SupabaseClient) {
  window.localStorage.removeItem(REGISTERED_KEY)
  const subscription = await currentSubscription()
  if (!subscription) return
  // 인터넷이 끊겨 목록에서 지우지 못해도 등록은 풉니다. 그러면 다음에 보낼 때 서버가 지웁니다.
  await client
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", subscription.endpoint)
  await subscription.unsubscribe()
}

export async function sendTestPush(client: SupabaseClient) {
  const subscription = await currentSubscription()
  const { data } = await client.auth.getSession()
  await readJson(
    await fetch("/api/push/test", {
      method: "POST",
      headers: { Authorization: `Bearer ${data.session?.access_token}` },
      body: JSON.stringify({ endpoint: subscription?.endpoint }),
    })
  )
}
