"use client"

import * as React from "react"
import {
  MoreHorizontalIcon,
  NotebookPenIcon,
  PencilIcon,
  PlusIcon,
  SearchXIcon,
  Trash2Icon,
} from "lucide-react"

import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog"
import { NoteFormDialog } from "@/components/note-form-dialog"
import {
  ALL_PROJECTS,
  NO_PROJECT,
  ProjectSelect,
} from "@/components/project-select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  NOTE_KIND_LABELS,
  NOTE_KIND_ORDER,
  type Note,
  type NoteInput,
  type NoteKind,
} from "@/lib/notes"
import type { Project } from "@/lib/projects"
import { cn } from "@/lib/utils"

type KindFilter = NoteKind | "all"

const KIND_BADGE: Record<
  NoteKind,
  React.ComponentProps<typeof Badge>["variant"]
> = {
  learned: "default",
  log: "secondary",
  issue: "outline",
}

/** 이보다 긴 내용은 접어서 보여 줍니다. */
const LONG_BODY_LINES = 8
const LONG_BODY_CHARS = 500

type NotesTabProps = {
  notes: Note[]
  projects: Project[]
  /** 프로젝트 필터 (ALL_PROJECTS, NO_PROJECT 또는 프로젝트 id). 참고 자료 탭과 함께 씁니다. */
  projectFilter: string
  onProjectFilterChange: (value: string) => void
  onSave: (input: NoteInput, id?: string) => Promise<boolean>
  onDelete: (note: Note) => void
}

export function NotesTab({
  notes,
  projects,
  projectFilter,
  onProjectFilterChange,
  onSave,
  onDelete,
}: NotesTabProps) {
  const [query, setQuery] = React.useState("")
  const [kindFilter, setKindFilter] = React.useState<KindFilter>("all")
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Note | null>(null)
  const [deleting, setDeleting] = React.useState<Note | null>(null)

  const projectNames = React.useMemo(
    () => new Map(projects.map((p) => [p.id, p.name])),
    [projects]
  )

  // 고른 프로젝트가 지워졌으면 전체로 봅니다.
  const activeProject =
    projectFilter === NO_PROJECT || projectNames.has(projectFilter)
      ? projectFilter
      : ALL_PROJECTS

  const visible = React.useMemo(() => {
    const needle = query.trim().toLowerCase()
    return notes
      .filter((n) => kindFilter === "all" || n.kind === kindFilter)
      .filter((n) =>
        activeProject === ALL_PROJECTS
          ? true
          : activeProject === NO_PROJECT
            ? n.project_id === null
            : n.project_id === activeProject
      )
      .filter(
        (n) =>
          !needle ||
          n.title.toLowerCase().includes(needle) ||
          n.body.toLowerCase().includes(needle)
      )
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          b.created_at.localeCompare(a.created_at)
      )
  }, [notes, query, kindFilter, activeProject])

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="제목, 내용 검색"
          aria-label="노트 검색"
          className="w-full sm:w-64"
        />
        <ToggleGroup
          aria-label="종류로 걸러 보기"
          variant="outline"
          value={[kindFilter]}
          onValueChange={(value) =>
            setKindFilter((value[0] as KindFilter | undefined) ?? "all")
          }
          className="flex-wrap"
        >
          <ToggleGroupItem value="all">전체</ToggleGroupItem>
          {NOTE_KIND_ORDER.map((kind) => (
            <ToggleGroupItem key={kind} value={kind}>
              {NOTE_KIND_LABELS[kind]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <ProjectSelect
          includeAll
          projects={projects}
          value={activeProject}
          onValueChange={onProjectFilterChange}
          aria-label="프로젝트로 걸러 보기"
          className="w-56"
        />
        <Button onClick={openCreate} className="ml-auto">
          <PlusIcon data-icon="inline-start" />새 노트
        </Button>
      </div>

      {notes.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <NotebookPenIcon />
            </EmptyMedia>
            <EmptyTitle>아직 노트가 없습니다</EmptyTitle>
            <EmptyDescription>
              오늘 배운 것이나 막혔다가 해결한 일을 한 줄이라도 적어 두세요.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={openCreate}>
              <PlusIcon data-icon="inline-start" />새 노트
            </Button>
          </EmptyContent>
        </Empty>
      ) : visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>조건에 맞는 노트가 없습니다</EmptyTitle>
            <EmptyDescription>검색어나 필터를 바꿔 보세요.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              variant="outline"
              onClick={() => {
                setQuery("")
                setKindFilter("all")
                onProjectFilterChange(ALL_PROJECTS)
              }}
            >
              필터 지우기
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((note) => (
            <li key={note.id}>
              <NoteCard
                note={note}
                projectName={
                  note.project_id
                    ? (projectNames.get(note.project_id) ?? null)
                    : null
                }
                onEdit={() => {
                  setEditing(note)
                  setFormOpen(true)
                }}
                onDelete={() => setDeleting(note)}
              />
            </li>
          ))}
        </ul>
      )}

      <NoteFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        note={editing}
        projects={projects}
        defaultProjectId={
          projectNames.has(activeProject) ? activeProject : null
        }
        onSubmit={(input) => onSave(input, editing?.id)}
      />

      <ConfirmDeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        title="노트를 삭제할까요?"
        description={`“${deleting?.title ?? ""}” 노트가 삭제되며 되돌릴 수 없습니다.`}
        onConfirm={() => {
          if (deleting) onDelete(deleting)
          setDeleting(null)
        }}
      />
    </div>
  )
}

function NoteCard({
  note,
  projectName,
  onEdit,
  onDelete,
}: {
  note: Note
  projectName: string | null
  onEdit: () => void
  onDelete: () => void
}) {
  const [expanded, setExpanded] = React.useState(false)
  const isLong =
    note.body.length > LONG_BODY_CHARS ||
    note.body.split("\n").length > LONG_BODY_LINES

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{note.title}</CardTitle>
        <CardDescription className="flex min-w-0 flex-wrap items-center gap-2">
          <time dateTime={note.date} className="tabular-nums">
            {note.date}
          </time>
          <Badge variant={KIND_BADGE[note.kind]}>
            {NOTE_KIND_LABELS[note.kind]}
          </Badge>
          {projectName && (
            <Badge variant="outline" className="max-w-full shrink">
              <span className="truncate">{projectName}</span>
            </Badge>
          )}
        </CardDescription>
        <CardAction>
          <NoteMenu note={note} onEdit={onEdit} onDelete={onDelete} />
        </CardAction>
      </CardHeader>
      {note.body && (
        <CardContent className="flex flex-col items-start gap-2">
          <p
            className={cn(
              "w-full leading-relaxed wrap-anywhere whitespace-pre-wrap",
              isLong && !expanded && "line-clamp-6"
            )}
          >
            {note.body}
          </p>
          {isLong && (
            <Button
              variant="link"
              size="sm"
              className="px-0"
              aria-expanded={expanded}
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? "접기" : "더 보기"}
            </Button>
          )}
        </CardContent>
      )}
    </Card>
  )
}

export function NoteMenu({
  note,
  onEdit,
  onDelete,
}: {
  note: Note
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`${note.title} 작업 메뉴`}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onEdit}>
            <PencilIcon />
            수정
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            <Trash2Icon />
            삭제
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
