import "server-only"

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import webpush, { WebPushError } from "web-push"

import { isPushService, type PushMessage } from "@/lib/reminders"

/** 알림을 켠 기기 한 대 (push_subscriptions 표의 한 줄). */
export type Device = { endpoint: string; p256dh: string; auth: string }

type PushKeys = { public_key: string; private_key: string }

class MissingKeyError extends Error {}

/**
 * 모든 사용자의 기록을 읽을 수 있는 서버 전용 클라이언트. 화면 쪽 코드에서는 절대 쓰지 않습니다.
 * 비밀 키는 Vercel 의 Supabase 연동이 환경 변수로 넣어 줍니다.
 */
export function serviceClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new MissingKeyError("SUPABASE_SECRET_KEY is not set")
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/**
 * 알림을 보내는 쪽이 이 서버임을 증명하는 열쇠 한 쌍.
 * 처음 쓸 때 한 번 만들어, 서버만 볼 수 있는 표에 넣어 둡니다.
 */
export async function pushKeys(client: SupabaseClient): Promise<PushKeys> {
  const read = async () => {
    const { data } = await client
      .from("push_keys")
      .select("public_key, private_key")
      .maybeSingle<PushKeys>()
      .throwOnError()
    return data
  }
  const saved = await read()
  if (saved) return saved

  const { publicKey, privateKey } = webpush.generateVAPIDKeys()
  // 두 요청이 함께 만들었으면, 먼저 들어간 것을 둘 다 씁니다.
  await client
    .from("push_keys")
    .upsert(
      { public_key: publicKey, private_key: privateKey },
      { onConflict: "id", ignoreDuplicates: true }
    )
    .throwOnError()
  const created = await read()
  if (!created) throw new Error("push keys were not stored")
  return created
}

/** 기기 한 대로 알림을 보냅니다. 앱을 지웠거나 알림을 끈 기기면 목록에서 지웁니다. 보냈으면 true. */
export async function sendPush(
  client: SupabaseClient,
  keys: PushKeys,
  device: Device,
  message: PushMessage
): Promise<boolean> {
  if (!isPushService(device.endpoint)) return false
  try {
    await webpush.sendNotification(
      {
        endpoint: device.endpoint,
        keys: { p256dh: device.p256dh, auth: device.auth },
      },
      JSON.stringify(message),
      {
        vapidDetails: {
          subject: `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "project-racode.vercel.app"}`,
          publicKey: keys.public_key,
          privateKey: keys.private_key,
        },
        TTL: 24 * 60 * 60, // 폰이 꺼져 있으면 하루 동안 기다렸다가 전합니다.
        urgency: "high",
        timeout: 10_000,
      }
    )
    return true
  } catch (error) {
    if (
      error instanceof WebPushError &&
      (error.statusCode === 404 || error.statusCode === 410)
    ) {
      await client
        .from("push_subscriptions")
        .delete()
        .eq("endpoint", device.endpoint)
    } else {
      console.error("push failed", error)
    }
    return false
  }
}

/** 화면에 보일 말로 바꾼 오류 응답. 자세한 내용은 서버 기록(Vercel 의 Logs)에만 남깁니다. */
export function errorResponse(error: unknown): Response {
  console.error(error)
  const code = (error as { code?: string }).code
  return Response.json(
    {
      message:
        error instanceof MissingKeyError
          ? "서버에 SUPABASE_SECRET_KEY 가 없습니다. Vercel 에서 Supabase 연동을 확인해 주세요."
          : code === "PGRST205"
            ? "데이터베이스에 알림 표가 아직 없습니다. supabase/schema.sql 을 SQL Editor 에서 다시 실행해 주세요."
            : "알림 서버에 문제가 생겼습니다. 잠시 뒤 다시 시도해 주세요.",
    },
    { status: 500 }
  )
}
