"use client"

import * as React from "react"
import type { SupabaseClient } from "@supabase/supabase-js"

import { keepPushAlive, pushStatus, type PushStatus } from "@/lib/push"
import { DEFAULT_REMINDERS, type ReminderSettings } from "@/lib/reminders"
import { errorMessage } from "@/lib/utils"

type Reminders = {
  client: SupabaseClient
  /** 기본 알림 설정. 아직 읽지 못했거나 데이터베이스에 알림 표가 없으면 null. */
  settings: ReminderSettings | null
  setSettings: (settings: ReminderSettings) => void
  /** 설정을 읽지 못한 까닭 */
  problem: string | null
  /** 이 기기에서 알림을 받고 있는지. 아직 확인하지 않았으면 null. */
  device: PushStatus | null
  /** 알림을 켠 기기가 한 대도 없는지 */
  noDevices: boolean
  /** 설정과 이 기기의 상태를 다시 읽습니다. */
  refresh: () => Promise<void>
}

const RemindersContext = React.createContext<Reminders | null>(null)

/** 마감 알림. 클라우드에 저장할 때만 쓸 수 있고, 그 밖에는 null 입니다. */
export function useReminders() {
  return React.useContext(RemindersContext)
}

export function RemindersProvider({
  client,
  children,
}: {
  client: SupabaseClient
  children: React.ReactNode
}) {
  const [settings, setSettings] = React.useState<ReminderSettings | null>(null)
  const [problem, setProblem] = React.useState<string | null>(null)
  const [device, setDevice] = React.useState<PushStatus | null>(null)
  const [noDevices, setNoDevices] = React.useState(false)

  const refresh = React.useCallback(async () => {
    const [status, { data, error }, devices] = await Promise.all([
      pushStatus(),
      client
        .from("reminder_settings")
        .select("days, hour")
        .maybeSingle<ReminderSettings>(),
      client.from("push_subscriptions").select("endpoint").limit(1),
    ])
    setDevice(status)
    setNoDevices(devices.data?.length === 0)
    if (error) {
      setProblem(
        error.code === "PGRST205"
          ? "데이터베이스에 알림 표가 아직 없습니다. supabase/schema.sql 을 Supabase 의 SQL Editor 에서 실행한 뒤 이 창을 다시 열어 주세요."
          : errorMessage(error)
      )
    } else {
      setSettings(data ?? DEFAULT_REMINDERS)
      setProblem(null)
    }
  }, [client])

  React.useEffect(() => {
    void keepPushAlive(client)
      .catch(() => undefined)
      .then(refresh)
  }, [client, refresh])

  // 폰의 설정에서 알림을 허용하고 돌아왔을 때 바로 맞춥니다.
  React.useEffect(() => {
    const check = () => {
      if (document.visibilityState === "visible") {
        void pushStatus().then(setDevice)
      }
    }
    document.addEventListener("visibilitychange", check)
    return () => document.removeEventListener("visibilitychange", check)
  }, [])

  return (
    <RemindersContext
      value={{
        client,
        settings,
        setSettings,
        problem,
        device,
        noDevices,
        refresh,
      }}
    >
      {children}
    </RemindersContext>
  )
}
