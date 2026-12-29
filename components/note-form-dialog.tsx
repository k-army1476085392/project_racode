"use client"

import * as React from "react"

import { NO_PROJECT, ProjectSelect } from "@/components/project-select"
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
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useBackToClose } from "@/hooks/use-back-to-close"
import { todayString } from "@/lib/dates"
import {
  NOTE_KIND_LABELS,
  NOTE_KIND_ORDER,
  type Note,
  type NoteInput,
  type NoteKind,
} from "@/lib/notes"
import type { Project } from "@/lib/projects"

const TITLE_EXAMPLES: Record<NoteKind, string> = {
  learned: "예: 카메라는 https나 localhost에서만 열린다",
  log: "예: 발표 자료 절반 만듦",
  issue: "예: 로그인이 안 되던 문제 고침",
}

type NoteFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 수정할 노트. 없으면 새로 만듭니다. */
  note: Note | null
  projects: Project[]
  /** 새 노트를 만들 때 미리 골라 둘 프로젝트. */
  defaultProjectId: string | null
  /** 새 노트를 만들 때 미리 넣어 둘 날짜와 종류. 없으면 오늘, "배운 것". */
  defaultDate?: string
  defaultKind?: NoteKind
  /** 새 노트를 만들 때 창 위쪽에 보일 말. */
  createTitle?: string
  onSubmit: (input: NoteInput) => Promise<boolean>
}

export function NoteFormDialog({
  open,
  onOpenChange,
  note,
  projects,
  defaultProjectId,
  defaultDate,
  defaultKind,
  createTitle = "새 노트",
  onSubmit,
}: NoteFormDialogProps) {
  useBackToClose(open, () => onOpenChange(false))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{note ? "노트 수정" : createTitle}</DialogTitle>
          <DialogDescription>
            배운 것, 작업한 내용, 문제를 해결한 과정을 적어 둡니다.
          </DialogDescription>
        </DialogHeader>
        <NoteForm
          note={note}
          projects={projects}
          defaultProjectId={defaultProjectId}
          defaultDate={defaultDate}
          defaultKind={defaultKind}
          onSubmit={onSubmit}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function NoteForm({
  note,
  projects,
  defaultProjectId,
  defaultDate,
  defaultKind = "learned",
  onSubmit,
  onDone,
}: Omit<NoteFormDialogProps, "open" | "onOpenChange" | "createTitle"> & {
  onDone: () => void
}) {
  const [title, setTitle] = React.useState(note?.title ?? "")
  const [kind, setKind] = React.useState<NoteKind>(note?.kind ?? defaultKind)
  const [date, setDate] = React.useState(
    note?.date ?? defaultDate ?? todayString()
  )
  const [projectId, setProjectId] = React.useState(
    (note ? note.project_id : defaultProjectId) ?? NO_PROJECT
  )
  const [body, setBody] = React.useState(note?.body ?? "")
  const [titleMissing, setTitleMissing] = React.useState(false)
  const [saving, setSaving] = React.useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) {
      setTitleMissing(true)
      return
    }
    setSaving(true)
    const ok = await onSubmit({
      title: trimmed,
      kind,
      date: date || todayString(),
      project_id: projectId === NO_PROJECT ? null : projectId,
      body: body.trim(),
    })
    setSaving(false)
    if (ok) onDone()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
      <FieldGroup>
        <Field data-invalid={titleMissing || undefined}>
          <FieldLabel htmlFor="note-title">제목</FieldLabel>
          <Input
            id="note-title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              setTitleMissing(false)
            }}
            placeholder={TITLE_EXAMPLES[kind]}
            aria-invalid={titleMissing || undefined}
            autoFocus
          />
          {titleMissing && (
            <FieldDescription>제목을 입력해 주세요.</FieldDescription>
          )}
        </Field>

        <Field>
          <FieldTitle id="note-kind-label">종류</FieldTitle>
          <ToggleGroup
            aria-labelledby="note-kind-label"
            variant="outline"
            value={[kind]}
            onValueChange={(value) => {
              const next = value[0] as NoteKind | undefined
              if (next) setKind(next)
            }}
          >
            {NOTE_KIND_ORDER.map((value) => (
              <ToggleGroupItem key={value} value={value}>
                {NOTE_KIND_LABELS[value]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="note-date">날짜</FieldLabel>
            <Input
              id="note-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="note-project">프로젝트</FieldLabel>
            <ProjectSelect
              id="note-project"
              projects={projects}
              value={projectId}
              onValueChange={setProjectId}
              className="w-full"
            />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="note-body">내용</FieldLabel>
          <Textarea
            id="note-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={"무엇을 했고, 무엇을 알게 됐는지.\n명령어나 코드도 그대로 붙여 둘 수 있습니다."}
            rows={8}
            className="max-h-72"
          />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          취소
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Spinner data-icon="inline-start" />}
          {note ? "저장" : "만들기"}
        </Button>
      </DialogFooter>
    </form>
  )
}
