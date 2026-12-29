"use client"

import * as React from "react"
import type { SupabaseClient } from "@supabase/supabase-js"
import { BellIcon, BellOffIcon, DatabaseIcon } from "lucide-react"

import { ReminderDays, useReminderDays } from "@/components/reminder-days"
import { useReminders } from "@/components/reminders-provider"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { useBackToClose } from "@/hooks/use-back-to-close"
import {
  disablePush,
  enablePush,
  sendTestPush,
  type PushStatus,
} from "@/lib/push"
import { hourLabel, type ReminderSettings } from "@/lib/reminders"
import { errorMessage } from "@/lib/utils"

const HOUR_ITEMS = Array.from({ length: 24 }, (_, hour) => ({
  value: String(hour),
  label: hourLabel(hour),
}))

const DEVICE_TEXT: Record<PushStatus, string> = {
  on: "이 기기에서 알림을 받고 있습니다.",
  off: "이 기기에서는 알림이 꺼져 있습니다. 폰과 PC에서 모두 받으려면 기기마다 한 번씩 켜 주세요.",
  blocked:
    "이 앱의 알림이 막혀 있습니다. 폰은 설정의 앱 목록에서, PC는 주소창 왼쪽의 사이트 설정에서 알림을 허용한 뒤 이 화면으로 돌아오세요.",
  "install-first":
    "아이폰과 아이패드(iOS 16.4 이상)에서는 홈 화면에 추가한 앱에서만 알림을 켤 수 있습니다. 사파리의 공유 단추에서 ‘홈 화면에 추가’를 누른 뒤, 새로 생긴 아이콘으로 여세요.",
  unsupported:
    "이 브라우저에서는 알림을 받을 수 없습니다. 크롬, 엣지, 삼성 인터넷에서 열어 주세요.",
}

/** 화면 위쪽의 알림 단추와, 누르면 열리는 마감 알림 설정 창. */
export function RemindersButton() {
  const reminders = useReminders()
  const [open, setOpen] = React.useState(false)
  useBackToClose(open, () => setOpen(false))
  if (!reminders) return null
  const { settings, problem, device, refresh } = reminders

  return (
    <>
      <Button
        variant="outline"
        onClick={() => {
          setOpen(true)
          void refresh()
        }}
      >
        {device === "on" ? (
          <BellIcon data-icon="inline-start" />
        ) : (
          <BellOffIcon data-icon="inline-start" />
        )}
        알림
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>마감 알림</DialogTitle>
            <DialogDescription>
              마감일이 다가오면 폰이나 PC로 알려 드립니다. 완료한 프로젝트는
              알리지 않습니다.
            </DialogDescription>
          </DialogHeader>
          {settings ? (
            <RemindersForm
              // 다른 기기에서 바꾼 설정을 읽어 오면 새로 그립니다.
              key={JSON.stringify(settings)}
              settings={settings}
              onDone={() => setOpen(false)}
            />
          ) : problem ? (
            <Alert>
              <DatabaseIcon />
              <AlertTitle>알림 설정을 읽지 못했습니다</AlertTitle>
              <AlertDescription>{problem}</AlertDescription>
            </Alert>
          ) : (
            <Spinner className="mx-auto" />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

function RemindersForm({
  settings,
  onDone,
}: {
  settings: ReminderSettings
  onDone: () => void
}) {
  const { client, setSettings } = useReminders()!
  const picker = useReminderDays(settings.days)
  const [hour, setHour] = React.useState(String(settings.hour))
  const [saving, setSaving] = React.useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const days = picker.commit()
    if (!days) return
    const next = { days, hour: Number(hour) }
    setSaving(true)
    const { error } = await client
      .from("reminder_settings")
      .upsert({ ...next, updated_at: new Date().toISOString() })
    setSaving(false)
    if (error) {
      toast.add({
        title: "저장하지 못했습니다.",
        description: errorMessage(error),
        type: "error",
      })
      return
    }
    setSettings(next)
    toast.add({ title: "알림 설정을 저장했습니다.", type: "success" })
    onDone()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
      <FieldGroup>
        <DeviceField />

        <Field>
          <FieldTitle id="reminder-days-label">며칠 전에 알릴까요?</FieldTitle>
          <ReminderDays labelledBy="reminder-days-label" {...picker} />
          <FieldDescription>
            한 프로젝트만 다르게 하려면 그 프로젝트의 수정 창에서 바꾸세요.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="reminder-hour">몇 시에 알릴까요?</FieldLabel>
          <Select
            items={HOUR_ITEMS}
            value={hour}
            onValueChange={(value) => {
              if (value) setHour(value)
            }}
          >
            <SelectTrigger id="reminder-hour" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {HOUR_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            한국 시간이며, 15분쯤 늦게 올 수 있습니다.
          </FieldDescription>
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          취소
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Spinner data-icon="inline-start" />}
          저장
        </Button>
      </DialogFooter>
    </form>
  )
}

/** 이 기기에서 알림을 켜고 끄고 시험하는 칸. 누르면 바로 적용됩니다. */
function DeviceField() {
  const { client, device, refresh } = useReminders()!
  const [busy, setBusy] = React.useState(false)

  async function run(
    action: (client: SupabaseClient) => Promise<void>,
    texts: { done: string; description?: string; failed: string }
  ) {
    setBusy(true)
    try {
      await action(client)
      toast.add({
        title: texts.done,
        description: texts.description,
        type: "success",
      })
    } catch (error) {
      toast.add({
        title: texts.failed,
        description: errorMessage(error),
        type: "error",
      })
    }
    await refresh()
    setBusy(false)
  }

  if (!device) return null
  return (
    <Field>
      <FieldTitle>이 기기</FieldTitle>
      <FieldDescription>{DEVICE_TEXT[device]}</FieldDescription>
      {device === "off" && (
        <Button
          type="button"
          disabled={busy}
          onClick={() =>
            void run(enablePush, {
              done: "알림을 켰습니다.",
              failed: "알림을 켜지 못했습니다.",
            })
          }
        >
          {busy ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <BellIcon data-icon="inline-start" />
          )}
          알림 켜기
        </Button>
      )}
      {device === "on" && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() =>
              void run(sendTestPush, {
                done: "시험 알림을 보냈습니다.",
                description:
                  "뜨지 않으면 폰이나 PC의 방해 금지 모드와 알림 설정을 확인해 주세요.",
                failed: "시험 알림을 보내지 못했습니다.",
              })
            }
          >
            시험 알림 보내기
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() =>
              void run(disablePush, {
                done: "알림을 껐습니다.",
                failed: "알림을 끄지 못했습니다.",
              })
            }
          >
            이 기기에서 끄기
          </Button>
        </div>
      )}
    </Field>
  )
}
