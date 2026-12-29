import {
  errorResponse,
  pushKeys,
  sendPush,
  serviceClient,
  type Device,
} from "@/lib/server/push"

/** 로그인한 사람이 지금 쓰는 기기로 시험 알림을 보냅니다. */
export async function POST(request: Request) {
  try {
    const client = serviceClient()
    const token = request.headers.get("authorization")?.replace("Bearer ", "")
    const { data } = await client.auth.getUser(token ?? "")
    if (!data.user) {
      return Response.json(
        { message: "로그인한 뒤 다시 시도해 주세요." },
        { status: 401 }
      )
    }

    const { endpoint } = (await request.json()) as { endpoint: string }
    const { data: device } = await client
      .from("push_subscriptions")
      .select("endpoint, p256dh, auth")
      .eq("user_id", data.user.id) // 자기 기기로만 보낼 수 있습니다.
      .eq("endpoint", endpoint)
      .maybeSingle<Device>()
      .throwOnError()
    const sent =
      device !== null &&
      (await sendPush(client, await pushKeys(client), device, {
        title: "시험 알림입니다",
        body: "마감일이 다가오면 이렇게 알려 드립니다.",
        tag: "test",
      }))
    return sent
      ? Response.json({ ok: true })
      : Response.json(
          { message: "이 기기의 알림을 껐다가 다시 켜 주세요." },
          { status: 409 }
        )
  } catch (error) {
    return errorResponse(error)
  }
}
