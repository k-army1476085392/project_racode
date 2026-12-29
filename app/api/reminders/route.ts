import { errorResponse } from "@/lib/server/push"
import { sendDueReminders } from "@/lib/server/reminders"

/**
 * 마감 알림을 보냅니다. Vercel 이 한 시간마다 부릅니다 (vercel.json 의 schedules).
 * 정한 시각이 지난 알림만, 한 번씩만 보내므로 다른 사람이 이 주소를 불러도 달라지는 것이 없습니다.
 * 환경 변수 CRON_SECRET 을 넣어 두면 Vercel 이 부를 때만 실행합니다.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 })
  }
  try {
    console.log("reminders", await sendDueReminders(new Date()))
    return Response.json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}
