import "server-only"

import { daysBetween, formatDay } from "@/lib/dates"
import { DEFAULT_REMINDERS, type ReminderSettings } from "@/lib/reminders"
import {
  pushKeys,
  sendPush,
  serviceClient,
  type Device,
} from "@/lib/server/push"

type DueProject = {
  id: string
  user_id: string
  name: string
  due_date: string
  remind_days: number[] | null
}

/**
 * 지금 알려야 할 마감일을 찾아 보냅니다. 한 시간마다 실행됩니다 (vercel.json).
 * 보낸 알림은 적어 두므로, 여러 번 실행해도 같은 알림이 두 번 가지 않습니다.
 */
export async function sendDueReminders(now: Date) {
  // 한국 시간은 언제나 UTC 보다 9시간 빠릅니다.
  const korea = new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString()
  const today = korea.slice(0, 10)
  const hour = Number(korea.slice(11, 13))

  const client = serviceClient()
  const { data: devices } = await client
    .from("push_subscriptions")
    .select("user_id, endpoint, p256dh, auth")
    .overrideTypes<(Device & { user_id: string })[], { merge: false }>()
    .throwOnError()
  if (devices.length === 0) return { due: 0, sent: 0 }

  const users = [...new Set(devices.map((device) => device.user_id))]
  const [{ data: projects }, { data: saved }] = await Promise.all([
    client
      .from("projects")
      .select("id, user_id, name, due_date, remind_days")
      .in("user_id", users)
      .neq("status", "done")
      .gte("due_date", today)
      .order("due_date")
      .overrideTypes<DueProject[], { merge: false }>()
      .throwOnError(),
    client
      .from("reminder_settings")
      .select("user_id, days, hour")
      .in("user_id", users)
      .overrideTypes<
        (ReminderSettings & { user_id: string })[],
        { merge: false }
      >()
      .throwOnError(),
  ])
  const settings = new Map(saved.map((row) => [row.user_id, row]))

  const due = projects
    .map((project) => ({ project, days: daysBetween(today, project.due_date) }))
    .filter(({ project, days }) => {
      const own = settings.get(project.user_id) ?? DEFAULT_REMINDERS
      return (
        hour >= own.hour && (project.remind_days ?? own.days).includes(days)
      )
    })
  if (due.length === 0) return { due: 0, sent: 0 }

  const keys = await pushKeys(client)
  let sent = 0
  for (const { project, days } of due) {
    // 보내기 전에 먼저 적습니다. 이미 적혀 있으면 보낸 알림이므로 건너뜁니다.
    const record = { project_id: project.id, due_date: project.due_date, days }
    const { data: added } = await client
      .from("sent_reminders")
      .upsert(record, {
        onConflict: "project_id,due_date,days",
        ignoreDuplicates: true,
      })
      .select("days")
      .throwOnError()
    if (added.length === 0) continue

    const results = await Promise.all(
      devices
        .filter((device) => device.user_id === project.user_id)
        .map((device) =>
          sendPush(client, keys, device, {
            dueDate: project.due_date,
            body: `${project.name}\n마감일 ${formatDay(project.due_date)}`,
            tag: `due-${project.id}`,
          })
        )
    )
    if (results.includes(true)) {
      sent++
    } else {
      // 한 대에도 보내지 못했으면 지워 두고, 다음 시간에 다시 해 봅니다.
      await client.from("sent_reminders").delete().match(record)
    }
  }
  return { due: due.length, sent }
}
