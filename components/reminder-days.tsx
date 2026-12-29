"use client"

import * as React from "react"
import { CheckIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { MAX_REMINDER_DAYS, daysLabel, sortDays } from "@/lib/reminders"

/** 늘 보이는 선택지. 다른 날은 직접 적어 더합니다. */
const PRESETS = [30, 7, 1, 0]

/** 며칠 전에 알릴지 고르는 칸의 상태. ReminderDays 와 짝으로 씁니다. */
export function useReminderDays(initial: number[]) {
  const [days, setDays] = React.useState(initial)
  const [options, setOptions] = React.useState(() =>
    sortDays([...PRESETS, ...initial])
  )
  const [draft, setDraft] = React.useState("")
  const [draftWrong, setDraftWrong] = React.useState(false)

  /** 직접 적은 날까지 더한 목록을 돌려줍니다. 적은 숫자가 잘못되었으면 null. */
  function commit(): number[] | null {
    if (!draft.trim()) return days
    const added = Number(draft)
    if (!Number.isInteger(added) || added < 0 || added > MAX_REMINDER_DAYS) {
      setDraftWrong(true)
      return null
    }
    const next = sortDays([...days, added])
    setDays(next)
    setOptions(sortDays([...options, added]))
    setDraft("")
    return next
  }

  return {
    days,
    setDays,
    options,
    draft,
    setDraft: (text: string) => {
      setDraft(text)
      setDraftWrong(false)
    },
    draftWrong,
    commit,
  }
}

export function ReminderDays({
  labelledBy,
  days,
  setDays,
  options,
  draft,
  setDraft,
  draftWrong,
  commit,
}: ReturnType<typeof useReminderDays> & { labelledBy: string }) {
  const input = React.useRef<HTMLInputElement>(null)

  // 저장을 눌렀는데 숫자가 잘못되었으면, 고칠 칸이 보이게 그리로 옮깁니다.
  React.useEffect(() => {
    if (draftWrong) input.current?.focus()
  }, [draftWrong])

  return (
    <div className="flex flex-col gap-3">
      <ToggleGroup
        multiple
        aria-labelledby={labelledBy}
        variant="outline"
        value={days.map(String)}
        onValueChange={(value) => setDays(sortDays(value.map(Number)))}
        className="flex-wrap"
      >
        {options.map((option) => (
          <ToggleGroupItem key={option} value={String(option)}>
            {days.includes(option) && <CheckIcon data-icon="inline-start" />}
            {daysLabel(option)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="flex items-center gap-2">
        <Input
          ref={input}
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_REMINDER_DAYS}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // 엔터를 누르면 창을 저장하지 않고 이 날만 더합니다.
            if (e.key !== "Enter") return
            e.preventDefault()
            commit()
          }}
          placeholder="3"
          aria-label="며칠 전에 알릴지 직접 적기"
          aria-invalid={draftWrong || undefined}
          className="w-20"
        />
        <span>일 전</span>
        <Button type="button" variant="outline" onClick={() => commit()}>
          추가
        </Button>
      </div>
      {draftWrong && (
        <FieldError>
          0부터 {MAX_REMINDER_DAYS} 사이의 숫자를 적어 주세요.
        </FieldError>
      )}
    </div>
  )
}
