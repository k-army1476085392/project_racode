"use client"

import * as React from "react"

import { ReminderDays, useReminderDays } from "@/components/reminder-days"
import { useReminders } from "@/components/reminders-provider"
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
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useBackToClose } from "@/hooks/use-back-to-close"
import {
  PRIORITY_LABELS,
  PRIORITY_ORDER,
  STATUS_LABELS,
  STATUS_ORDER,
  clampProgress,
  datesInOrder,
  parseTags,
  type Project,
  type ProjectInput,
  type ProjectPriority,
  type ProjectStatus,
} from "@/lib/projects"
import { DEFAULT_REMINDERS, daysLabel } from "@/lib/reminders"

const STATUS_ITEMS = STATUS_ORDER.map((value) => ({
  value,
  label: STATUS_LABELS[value],
}))

/** 이 프로젝트의 마감 알림: 기본 설정대로 / 따로 정하기 / 받지 않기 */
type RemindMode = "default" | "custom" | "none"

type ProjectFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 수정할 프로젝트. 없으면 새로 만듭니다. */
  project: Project | null
  /** 저장에 성공하면 true 를 돌려줍니다. */
  onSubmit: (input: ProjectInput) => Promise<boolean>
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  project,
  onSubmit,
}: ProjectFormDialogProps) {
  useBackToClose(open, () => onOpenChange(false))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{project ? "프로젝트 수정" : "새 프로젝트"}</DialogTitle>
          <DialogDescription>
            상태, 날짜, 우선순위, 진행률과 메모를 기록합니다.
          </DialogDescription>
        </DialogHeader>
        <ProjectForm
          project={project}
          onSubmit={onSubmit}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function ProjectForm({
  project,
  onSubmit,
  onDone,
}: {
  project: Project | null
  onSubmit: (input: ProjectInput) => Promise<boolean>
  onDone: () => void
}) {
  const [name, setName] = React.useState(project?.name ?? "")
  const [status, setStatus] = React.useState<ProjectStatus>(
    project?.status ?? "planned"
  )
  const [priority, setPriority] = React.useState<ProjectPriority>(
    project?.priority ?? "medium"
  )
  const [progress, setProgress] = React.useState(
    String(project?.progress ?? 0)
  )
  const [tags, setTags] = React.useState(project?.tags.join(", ") ?? "")
  const [notes, setNotes] = React.useState(project?.notes ?? "")
  const [startDate, setStartDate] = React.useState(project?.start_date ?? "")
  const [dueDate, setDueDate] = React.useState(project?.due_date ?? "")
  const [nameMissing, setNameMissing] = React.useState(false)
  const [datesWrong, setDatesWrong] = React.useState(false)
  const [saving, setSaving] = React.useState(false)

  const reminders = useReminders()
  const defaultDays = reminders?.settings?.days ?? DEFAULT_REMINDERS.days
  const ownDays = project?.remind_days
  const [remindMode, setRemindMode] = React.useState<RemindMode>(
    !ownDays ? "default" : ownDays.length > 0 ? "custom" : "none"
  )
  const picker = useReminderDays(ownDays?.length ? ownDays : defaultDays)
  // 알림 표가 없는 데이터베이스나 다른 저장 방식에서는 보이지도 저장하지도 않습니다.
  const canRemind = Boolean(reminders?.settings && dueDate)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setNameMissing(true)
      return
    }
    if (!datesInOrder(startDate, dueDate)) {
      setDatesWrong(true)
      return
    }
    const customDays = remindMode === "custom" ? picker.commit() : []
    if (canRemind && !customDays) return
    setSaving(true)
    const ok = await onSubmit({
      name: trimmed,
      status,
      priority,
      progress: clampProgress(Number(progress)),
      tags: parseTags(tags),
      notes: notes.trim(),
      start_date: startDate || null,
      due_date: dueDate || null,
      ...(canRemind && {
        remind_days: remindMode === "default" ? null : customDays,
      }),
    })
    setSaving(false)
    if (ok) onDone()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
      <FieldGroup>
        <Field data-invalid={nameMissing || undefined}>
          <FieldLabel htmlFor="project-name">이름</FieldLabel>
          <Input
            id="project-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setNameMissing(false)
            }}
            placeholder="예: 홈페이지 개편"
            aria-invalid={nameMissing || undefined}
            autoFocus
          />
          {nameMissing && (
            <FieldDescription>프로젝트 이름을 입력해 주세요.</FieldDescription>
          )}
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel htmlFor="project-status">상태</FieldLabel>
            <Select
              items={STATUS_ITEMS}
              value={status}
              onValueChange={(value) => {
                if (value) setStatus(value as ProjectStatus)
              }}
            >
              <SelectTrigger id="project-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {STATUS_ITEMS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="project-progress">진행률 (%)</FieldLabel>
            <Input
              id="project-progress"
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              step={5}
              value={progress}
              onChange={(e) => setProgress(e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field data-invalid={datesWrong || undefined}>
            <FieldLabel htmlFor="project-start">시작일</FieldLabel>
            <Input
              id="project-start"
              type="date"
              value={startDate}
              aria-invalid={datesWrong || undefined}
              onChange={(e) => {
                setStartDate(e.target.value)
                setDatesWrong(false)
              }}
            />
          </Field>
          <Field data-invalid={datesWrong || undefined}>
            <FieldLabel htmlFor="project-due">마감일</FieldLabel>
            <Input
              id="project-due"
              type="date"
              value={dueDate}
              aria-invalid={datesWrong || undefined}
              onChange={(e) => {
                setDueDate(e.target.value)
                setDatesWrong(false)
              }}
            />
          </Field>
          {datesWrong && (
            <FieldError className="sm:col-span-2">
              마감일은 시작일과 같거나 그 뒤여야 합니다.
            </FieldError>
          )}
        </div>

        {canRemind && (
          <Field>
            <FieldTitle id="project-remind-label">마감 알림</FieldTitle>
            <ToggleGroup
              aria-labelledby="project-remind-label"
              variant="outline"
              value={[remindMode]}
              onValueChange={(value) => {
                const next = value[0] as RemindMode | undefined
                if (next) setRemindMode(next)
              }}
            >
              <ToggleGroupItem value="default">기본 설정</ToggleGroupItem>
              <ToggleGroupItem value="custom">따로 정하기</ToggleGroupItem>
              <ToggleGroupItem value="none">받지 않기</ToggleGroupItem>
            </ToggleGroup>
            {remindMode === "default" && (
              <FieldDescription>
                {defaultDays.map(daysLabel).join(", ") || "알리지 않음"}
              </FieldDescription>
            )}
            {remindMode === "custom" && (
              <ReminderDays labelledBy="project-remind-label" {...picker} />
            )}
            {remindMode !== "none" && reminders?.noDevices && (
              <FieldDescription>
                아직 알림을 켠 기기가 없습니다. 화면 위쪽의 ‘알림’ 단추에서 켤
                수 있습니다.
              </FieldDescription>
            )}
          </Field>
        )}

        <Field>
          <FieldTitle id="project-priority-label">우선순위</FieldTitle>
          <ToggleGroup
            aria-labelledby="project-priority-label"
            variant="outline"
            value={[priority]}
            onValueChange={(value) => {
              const next = value[0] as ProjectPriority | undefined
              if (next) setPriority(next)
            }}
          >
            {PRIORITY_ORDER.map((value) => (
              <ToggleGroupItem key={value} value={value}>
                {PRIORITY_LABELS[value]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>

        <Field>
          <FieldLabel htmlFor="project-tags">태그</FieldLabel>
          <Input
            id="project-tags"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="디자인, 회사, 개인"
          />
          <FieldDescription>쉼표로 구분해 여러 개를 적을 수 있습니다.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="project-notes">메모</FieldLabel>
          <Textarea
            id="project-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="다음에 할 일, 참고 링크 등"
            rows={4}
            className="max-h-48"
          />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          취소
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Spinner data-icon="inline-start" />}
          {project ? "저장" : "만들기"}
        </Button>
      </DialogFooter>
    </form>
  )
}
