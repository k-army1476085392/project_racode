"use client"

import * as React from "react"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FlagIcon,
  PencilIcon,
  PlayIcon,
  PlusIcon,
} from "lucide-react"

import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog"
import { NoteFormDialog } from "@/components/note-form-dialog"
import { NoteMenu } from "@/components/notes-tab"
import { ProjectDateDialog } from "@/components/project-date-dialog"
import { ProjectFormDialog } from "@/components/project-form-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  WEEKDAYS,
  addMonths,
  formatDay,
  formatMonth,
  monthDays,
  relativeDay,
  todayString,
} from "@/lib/dates"
import { NOTE_KIND_LABELS, type Note, type NoteInput } from "@/lib/notes"
import type { Project, ProjectInput } from "@/lib/projects"
import { cn } from "@/lib/utils"

type DayItems = { starts: Project[]; dues: Project[]; notes: Note[] }

const EMPTY_DAY: DayItems = { starts: [], dues: [], notes: [] }

/** 넓은 화면에서 하루 칸에 보일 줄 수. 더 많으면 "+2개"처럼 줄입니다. */
const MAX_LINES = 3

function groupByDay(projects: Project[], notes: Note[]) {
  const days = new Map<string, DayItems>()
  const at = (date: string) => {
    let items = days.get(date)
    if (!items) days.set(date, (items = { starts: [], dues: [], notes: [] }))
    return items
  }
  for (const project of projects) {
    if (project.start_date) at(project.start_date).starts.push(project)
    if (project.due_date) at(project.due_date).dues.push(project)
  }
  // 적은 순서대로
  const inOrder = [...notes].sort((a, b) =>
    a.created_at.localeCompare(b.created_at)
  )
  for (const note of inOrder) at(note.date).notes.push(note)
  return days
}

type CalendarTabProps = {
  projects: Project[]
  notes: Note[]
  onSaveProject: (input: ProjectInput, id?: string) => Promise<boolean>
  onSaveNote: (input: NoteInput, id?: string) => Promise<boolean>
  onDeleteNote: (note: Note) => void
}

export function CalendarTab({
  projects,
  notes,
  onSaveProject,
  onSaveNote,
  onDeleteNote,
}: CalendarTabProps) {
  const today = todayString()
  const [month, setMonth] = React.useState(today.slice(0, 7))
  const [selected, setSelected] = React.useState(today)

  const [noteOpen, setNoteOpen] = React.useState(false)
  const [editingNote, setEditingNote] = React.useState<Note | null>(null)
  const [deletingNote, setDeletingNote] = React.useState<Note | null>(null)
  const [datesOpen, setDatesOpen] = React.useState(false)
  const [projectOpen, setProjectOpen] = React.useState(false)
  const [editingProject, setEditingProject] = React.useState<Project | null>(
    null
  )

  const days = React.useMemo(
    () => groupByDay(projects, notes),
    [projects, notes]
  )

  function select(date: string) {
    setSelected(date)
    setMonth(date.slice(0, 7))
  }

  /** 달을 옮기면 그 달 1일을 고릅니다. 이번 달이면 오늘을 고릅니다. */
  function moveMonth(n: number) {
    const next = addMonths(month, n)
    select(today.startsWith(next) ? today : `${next}-01`)
  }

  function openNote(note: Note | null) {
    setEditingNote(note)
    setNoteOpen(true)
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <Card>
        <CardHeader className="flex items-center justify-between gap-2">
          <CardTitle className="tabular-nums">{formatMonth(month)}</CardTitle>
          <div className="flex items-center gap-1">
            <Button variant="outline" onClick={() => select(today)}>
              오늘
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="pointer-coarse:min-w-10"
              aria-label="이전 달"
              onClick={() => moveMonth(-1)}
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="pointer-coarse:min-w-10"
              aria-label="다음 달"
              onClick={() => moveMonth(1)}
            >
              <ChevronRightIcon />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 px-2 sm:px-(--card-spacing)">
          <div
            aria-hidden="true"
            className="grid grid-cols-7 text-center text-xs text-muted-foreground"
          >
            {WEEKDAYS.map((name, weekday) => (
              <span key={name} className={weekdayColor(weekday)}>
                {name}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border bg-border">
            {monthDays(month).map((date, index) => (
              <DayCell
                key={date}
                date={date}
                weekday={index % 7}
                items={days.get(date) ?? EMPTY_DAY}
                inMonth={date.startsWith(month)}
                isToday={date === today}
                isSelected={date === selected}
                onSelect={() => select(date)}
              />
            ))}
          </div>
          {/* 휴대폰에서는 칸이 좁아 그림으로만 보이므로 뜻을 적어 둡니다. */}
          <p className="flex items-center gap-3 text-xs text-muted-foreground sm:hidden">
            <span className="flex items-center gap-1">
              <StartMark /> 시작
            </span>
            <span className="flex items-center gap-1">
              <DueMark /> 마감
            </span>
            <span className="flex items-center gap-1">
              <NoteMark /> 한 일
            </span>
          </p>
        </CardContent>
      </Card>

      <DayPanel
        date={selected}
        today={today}
        items={days.get(selected) ?? EMPTY_DAY}
        projects={projects}
        onAddNote={() => openNote(null)}
        onEditNote={openNote}
        onDeleteNote={setDeletingNote}
        onSetDates={() => setDatesOpen(true)}
        onEditProject={(project) => {
          setEditingProject(project)
          setProjectOpen(true)
        }}
      />

      <NoteFormDialog
        open={noteOpen}
        onOpenChange={setNoteOpen}
        note={editingNote}
        projects={projects}
        defaultProjectId={null}
        defaultDate={selected}
        defaultKind="log"
        createTitle={`${formatDay(selected)}에 한 일`}
        onSubmit={(input) => onSaveNote(input, editingNote?.id)}
      />

      <ProjectDateDialog
        open={datesOpen}
        onOpenChange={setDatesOpen}
        date={selected}
        projects={projects}
        onSubmit={onSaveProject}
      />

      <ProjectFormDialog
        open={projectOpen}
        onOpenChange={setProjectOpen}
        project={editingProject}
        onSubmit={(input) => onSaveProject(input, editingProject?.id)}
      />

      <ConfirmDeleteDialog
        open={deletingNote !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingNote(null)
        }}
        title="노트를 삭제할까요?"
        description={`“${deletingNote?.title ?? ""}” 노트가 삭제되며 되돌릴 수 없습니다.`}
        onConfirm={() => {
          if (deletingNote) onDeleteNote(deletingNote)
          setDeletingNote(null)
        }}
      />
    </div>
  )
}

function weekdayColor(weekday: number) {
  if (weekday === 0) return "text-destructive"
  if (weekday === 6) return "text-blue-600 dark:text-blue-400"
  return undefined
}

const StartMark = () => <PlayIcon className="size-3 fill-current" />
const DueMark = () => (
  <FlagIcon className="size-3 fill-current text-destructive" />
)
const NoteMark = () => (
  <span className="size-1.5 rounded-full bg-muted-foreground" />
)

function DayCell({
  date,
  weekday,
  items,
  inMonth,
  isToday,
  isSelected,
  onSelect,
}: {
  date: string
  weekday: number
  items: DayItems
  inMonth: boolean
  isToday: boolean
  isSelected: boolean
  onSelect: () => void
}) {
  const { starts, dues, notes } = items
  const lines = [
    ...starts.map((project) => ({
      key: `start-${project.id}`,
      text: `시작 ${project.name}`,
      className: "bg-primary text-primary-foreground",
    })),
    ...dues.map((project) => ({
      key: `due-${project.id}`,
      text: `마감 ${project.name}`,
      className: "bg-destructive/10 text-destructive dark:bg-destructive/20",
    })),
    ...notes.map((note) => ({
      key: note.id,
      text: note.title,
      className: "bg-muted text-foreground",
    })),
  ]
  const shown = lines.length > MAX_LINES ? lines.slice(0, MAX_LINES - 1) : lines
  const label = [
    formatDay(date),
    starts.length > 0 && `시작 ${starts.length}개`,
    dues.length > 0 && `마감 ${dues.length}개`,
    notes.length > 0 && `한 일 ${notes.length}개`,
  ]
    .filter(Boolean)
    .join(", ")

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isSelected}
      aria-current={isToday ? "date" : undefined}
      onClick={onSelect}
      className={cn(
        "relative flex min-h-14 min-w-0 flex-col items-center gap-1 p-1 text-left transition-colors outline-none hover:bg-muted focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-24 sm:items-stretch sm:p-1.5",
        inMonth ? "bg-card" : "bg-background text-muted-foreground opacity-60",
        isSelected && "z-10 ring-2 ring-primary ring-inset"
      )}
    >
      <span
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-full text-xs tabular-nums",
          isToday
            ? "bg-primary font-semibold text-primary-foreground"
            : weekdayColor(weekday)
        )}
      >
        {Number(date.slice(8))}
      </span>

      {/* 휴대폰: 그림만 */}
      <span className="flex h-3 items-center gap-0.5 sm:hidden">
        {starts.length > 0 && <StartMark />}
        {dues.length > 0 && <DueMark />}
        {notes.length > 0 && <NoteMark />}
      </span>

      {/* 넓은 화면: 이름까지 */}
      <span className="hidden min-w-0 flex-col gap-0.5 sm:flex">
        {shown.map((line) => (
          <span
            key={line.key}
            className={cn(
              "truncate rounded-md px-1.5 py-0.5 text-xs",
              line.className
            )}
          >
            {line.text}
          </span>
        ))}
        {lines.length > shown.length && (
          <span className="px-1.5 text-xs text-muted-foreground">
            +{lines.length - shown.length}개
          </span>
        )}
      </span>
    </button>
  )
}

function DayPanel({
  date,
  today,
  items,
  projects,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onSetDates,
  onEditProject,
}: {
  date: string
  today: string
  items: DayItems
  projects: Project[]
  onAddNote: () => void
  onEditNote: (note: Note) => void
  onDeleteNote: (note: Note) => void
  onSetDates: () => void
  onEditProject: (project: Project) => void
}) {
  const { starts, dues, notes } = items
  const projectNames = new Map(projects.map((p) => [p.id, p.name]))
  const schedule = [
    ...starts.map((project) => ({
      project,
      what: "시작",
      mark: <StartMark />,
    })),
    ...dues.map((project) => ({ project, what: "마감", mark: <DueMark /> })),
  ]

  return (
    <Card aria-live="polite">
      <CardHeader>
        <CardTitle>{formatDay(date)}</CardTitle>
        <CardDescription>{relativeDay(date, today)}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Button onClick={onAddNote}>
            <PlusIcon data-icon="inline-start" />한 일 적기
          </Button>
          <Button
            variant="outline"
            disabled={projects.length === 0}
            onClick={onSetDates}
          >
            <FlagIcon data-icon="inline-start" />
            시작일·마감일 정하기
          </Button>
        </div>

        {schedule.length > 0 && (
          <ul className="flex flex-col divide-y">
            {schedule.map(({ project, what, mark }) => (
              <li
                key={`${what}-${project.id}`}
                className="flex items-center gap-2 py-2 first:pt-0 last:pb-0"
              >
                <span className="flex shrink-0 items-center gap-1 font-medium">
                  {mark}
                  {what}
                </span>
                <span className="min-w-0 flex-1 wrap-anywhere">
                  {project.name}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="pointer-coarse:min-w-10"
                  aria-label={`${project.name} 수정`}
                  onClick={() => onEditProject(project)}
                >
                  <PencilIcon />
                </Button>
              </li>
            ))}
          </ul>
        )}

        {notes.length > 0 && (
          <ul className="flex flex-col divide-y border-t pt-4">
            {notes.map((note) => {
              const projectName = note.project_id
                ? projectNames.get(note.project_id)
                : undefined
              return (
                <li
                  key={note.id}
                  className="flex items-start gap-2 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                    <span className="font-medium wrap-anywhere">
                      {note.title}
                    </span>
                    <span className="flex max-w-full flex-wrap gap-1">
                      <Badge variant="secondary">
                        {NOTE_KIND_LABELS[note.kind]}
                      </Badge>
                      {projectName && (
                        <Badge variant="outline" className="max-w-full shrink">
                          <span className="truncate">{projectName}</span>
                        </Badge>
                      )}
                    </span>
                    {note.body && (
                      <p className="line-clamp-4 wrap-anywhere whitespace-pre-wrap text-muted-foreground">
                        {note.body}
                      </p>
                    )}
                  </div>
                  <NoteMenu
                    note={note}
                    onEdit={() => onEditNote(note)}
                    onDelete={() => onDeleteNote(note)}
                  />
                </li>
              )
            })}
          </ul>
        )}

        {schedule.length === 0 && notes.length === 0 && (
          <p className="text-muted-foreground">이 날에 적힌 것이 없습니다.</p>
        )}
      </CardContent>
    </Card>
  )
}
