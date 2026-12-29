"use client"

import * as React from "react"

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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useBackToClose } from "@/hooks/use-back-to-close"
import { formatDay } from "@/lib/dates"
import {
  datesInOrder,
  toProjectInput,
  type Project,
  type ProjectInput,
} from "@/lib/projects"

type DateField = "start_date" | "due_date"

type ProjectDateDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 달력에서 고른 날 (YYYY-MM-DD) */
  date: string
  projects: Project[]
  /** 저장에 성공하면 true 를 돌려줍니다. */
  onSubmit: (input: ProjectInput, id: string) => Promise<boolean>
}

/** 달력에서 고른 날을 프로젝트의 시작일이나 마감일로 정하는 창. */
export function ProjectDateDialog({
  open,
  onOpenChange,
  ...props
}: ProjectDateDialogProps) {
  useBackToClose(open, () => onOpenChange(false))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{formatDay(props.date)}</DialogTitle>
          <DialogDescription>
            이 날을 프로젝트의 시작일이나 마감일로 정합니다.
          </DialogDescription>
        </DialogHeader>
        <ProjectDateForm {...props} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function ProjectDateForm({
  date,
  projects,
  onSubmit,
  onDone,
}: Omit<ProjectDateDialogProps, "open" | "onOpenChange"> & {
  onDone: () => void
}) {
  // 끝난 프로젝트는 아래쪽에 둡니다.
  const items = [...projects]
    .sort((a, b) => Number(a.status === "done") - Number(b.status === "done"))
    .map((project) => ({ value: project.id, label: project.name }))

  const [projectId, setProjectId] = React.useState(items[0]?.value ?? "")
  const [field, setField] = React.useState<DateField>("due_date")
  const [datesWrong, setDatesWrong] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const project = projects.find((p) => p.id === projectId)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!project) return
    const input = { ...toProjectInput(project), [field]: date }
    if (!datesInOrder(input.start_date, input.due_date)) {
      setDatesWrong(true)
      return
    }
    setSaving(true)
    const ok = await onSubmit(input, project.id)
    setSaving(false)
    if (ok) onDone()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="date-project">프로젝트</FieldLabel>
          <Select
            items={items}
            value={projectId}
            onValueChange={(value) => {
              setProjectId(value ?? "")
              setDatesWrong(false)
            }}
          >
            <SelectTrigger id="date-project" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {items.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {project && (
            <FieldDescription>
              지금 시작일 {project.start_date ?? "없음"}, 마감일{" "}
              {project.due_date ?? "없음"}
            </FieldDescription>
          )}
        </Field>

        <Field data-invalid={datesWrong || undefined}>
          <FieldTitle id="date-field-label">무엇으로 정할까요?</FieldTitle>
          <ToggleGroup
            aria-labelledby="date-field-label"
            variant="outline"
            value={[field]}
            onValueChange={(value) => {
              const next = value[0] as DateField | undefined
              if (!next) return
              setField(next)
              setDatesWrong(false)
            }}
          >
            <ToggleGroupItem value="start_date">시작일</ToggleGroupItem>
            <ToggleGroupItem value="due_date">마감일</ToggleGroupItem>
          </ToggleGroup>
          {datesWrong && project && (
            <FieldError>
              {field === "due_date"
                ? `시작일(${project.start_date})보다 앞선 날은 마감일로 정할 수 없습니다.`
                : `마감일(${project.due_date})보다 늦은 날은 시작일로 정할 수 없습니다.`}
            </FieldError>
          )}
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          취소
        </Button>
        <Button type="submit" disabled={saving || !project}>
          {saving && <Spinner data-icon="inline-start" />}
          저장
        </Button>
      </DialogFooter>
    </form>
  )
}
