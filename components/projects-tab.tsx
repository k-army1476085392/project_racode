"use client"

import * as React from "react"
import {
  FolderKanbanIcon,
  LinkIcon,
  MoreHorizontalIcon,
  NotebookPenIcon,
  PencilIcon,
  PlusIcon,
  SearchXIcon,
  Trash2Icon,
} from "lucide-react"

import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog"
import { ProjectFormDialog } from "@/components/project-form-dialog"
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
  DropdownMenuSeparator,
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
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { todayString } from "@/lib/dates"
import {
  PRIORITY_LABELS,
  PRIORITY_ORDER,
  STATUS_LABELS,
  STATUS_ORDER,
  dueLabel,
  type Project,
  type ProjectInput,
  type ProjectPriority,
  type ProjectStatus,
} from "@/lib/projects"
import type { LinkItem, Note } from "@/lib/notes"

type StatusFilter = ProjectStatus | "all"

const ALL_TAGS = "__all__"

const STATUS_BADGE: Record<
  ProjectStatus,
  React.ComponentProps<typeof Badge>["variant"]
> = {
  planned: "outline",
  active: "default",
  on_hold: "outline",
  done: "secondary",
}

const PRIORITY_BADGE: Record<
  ProjectPriority,
  React.ComponentProps<typeof Badge>["variant"]
> = {
  high: "destructive",
  medium: "secondary",
  low: "outline",
}

type ProjectsTabProps = {
  projects: Project[]
  notes: Note[]
  links: LinkItem[]
  /** 저장에 성공하면 true 를 돌려줍니다. id 가 있으면 수정, 없으면 새로 만듭니다. */
  onSave: (input: ProjectInput, id?: string) => Promise<boolean>
  onDelete: (project: Project) => void
  onOpenNotes: (projectId: string) => void
  onOpenLinks: (projectId: string) => void
}

export function ProjectsTab({
  projects,
  notes,
  links,
  onSave,
  onDelete,
  onOpenNotes,
  onOpenLinks,
}: ProjectsTabProps) {
  const [query, setQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all")
  const [tagFilter, setTagFilter] = React.useState(ALL_TAGS)

  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Project | null>(null)
  const [deleting, setDeleting] = React.useState<Project | null>(null)

  const allTags = React.useMemo(() => {
    const tags = new Set<string>()
    for (const project of projects) {
      for (const tag of project.tags) tags.add(tag)
    }
    return [...tags].sort((a, b) => a.localeCompare(b, "ko"))
  }, [projects])

  // 필터로 고른 태그가 더 이상 없으면 전체로 되돌립니다.
  const activeTag = allTags.includes(tagFilter) ? tagFilter : ALL_TAGS

  const tagItems = React.useMemo(
    () => [
      { value: ALL_TAGS, label: "모든 태그" },
      ...allTags.map((tag) => ({ value: tag, label: tag })),
    ],
    [allTags]
  )

  const visible = React.useMemo(() => {
    const needle = query.trim().toLowerCase()
    return projects
      .filter((p) => statusFilter === "all" || p.status === statusFilter)
      .filter((p) => activeTag === ALL_TAGS || p.tags.includes(activeTag))
      .filter(
        (p) =>
          !needle ||
          p.name.toLowerCase().includes(needle) ||
          p.notes.toLowerCase().includes(needle) ||
          p.tags.some((tag) => tag.toLowerCase().includes(needle))
      )
      .sort(
        (a, b) =>
          PRIORITY_ORDER.indexOf(a.priority) -
            PRIORITY_ORDER.indexOf(b.priority) ||
          b.updated_at.localeCompare(a.updated_at)
      )
  }, [projects, query, statusFilter, activeTag])

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(project: Project) {
    setEditing(project)
    setFormOpen(true)
  }

  const counts = React.useMemo(() => {
    const map = new Map<string, { notes: number; links: number }>()
    const at = (id: string) => {
      let entry = map.get(id)
      if (!entry) map.set(id, (entry = { notes: 0, links: 0 }))
      return entry
    }
    for (const note of notes) if (note.project_id) at(note.project_id).notes++
    for (const link of links) if (link.project_id) at(link.project_id).links++
    return map
  }, [notes, links])

  const hasProjects = projects.length > 0

  const projectActions: ProjectActions = {
    counts,
    onEdit: openEdit,
    onDelete: setDeleting,
    onOpenNotes,
    onOpenLinks,
  }

  return (
    <div className="flex flex-col gap-6">
      <SummaryCards projects={projects} />

      <Card>
        <CardHeader>
          <CardTitle>프로젝트</CardTitle>
          <CardDescription>
            우선순위가 높은 순, 그다음 최근에 수정한 순으로 보여 줍니다.
          </CardDescription>
          <CardAction>
            <Button onClick={openCreate}>
              <PlusIcon data-icon="inline-start" />새 프로젝트
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="이름, 메모, 태그 검색"
              aria-label="프로젝트 검색"
              className="w-full sm:w-64"
            />
            <ToggleGroup
              aria-label="상태로 걸러 보기"
              variant="outline"
              value={[statusFilter]}
              onValueChange={(value) =>
                setStatusFilter((value[0] as StatusFilter | undefined) ?? "all")
              }
              className="flex-wrap"
            >
              <ToggleGroupItem value="all">전체</ToggleGroupItem>
              {STATUS_ORDER.map((status) => (
                <ToggleGroupItem key={status} value={status}>
                  {STATUS_LABELS[status]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {allTags.length > 0 && (
              <Select
                items={tagItems}
                value={activeTag}
                onValueChange={(value) => setTagFilter(value ?? ALL_TAGS)}
              >
                <SelectTrigger aria-label="태그로 걸러 보기" className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {tagItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          </div>

          {!hasProjects ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FolderKanbanIcon />
                </EmptyMedia>
                <EmptyTitle>아직 프로젝트가 없습니다</EmptyTitle>
                <EmptyDescription>
                  첫 프로젝트를 만들어 상태와 진행률을 기록해 보세요.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button onClick={openCreate}>
                  <PlusIcon data-icon="inline-start" />새 프로젝트
                </Button>
              </EmptyContent>
            </Empty>
          ) : visible.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchXIcon />
                </EmptyMedia>
                <EmptyTitle>조건에 맞는 프로젝트가 없습니다</EmptyTitle>
                <EmptyDescription>
                  검색어나 필터를 바꿔 보세요.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery("")
                    setStatusFilter("all")
                    setTagFilter(ALL_TAGS)
                  }}
                >
                  필터 지우기
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <>
              <div className="hidden md:block">
                <ProjectTable projects={visible} {...projectActions} />
              </div>
              <ProjectList projects={visible} {...projectActions} />
            </>
          )}
        </CardContent>
      </Card>

      <ProjectFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        project={editing}
        onSubmit={(input) => onSave(input, editing?.id)}
      />

      <ConfirmDeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        title="프로젝트를 삭제할까요?"
        description={`“${deleting?.name ?? ""}” 프로젝트가 삭제되며 되돌릴 수 없습니다. 이 프로젝트에 묶인 노트와 참고 자료는 남습니다.`}
        onConfirm={() => {
          if (deleting) onDelete(deleting)
          setDeleting(null)
        }}
      />
    </div>
  )
}

function SummaryCards({ projects }: { projects: Project[] }) {
  const list = projects
  const total = list.length
  const active = list.filter((p) => p.status === "active").length
  const done = list.filter((p) => p.status === "done").length
  const average = total
    ? Math.round(list.reduce((sum, p) => sum + p.progress, 0) / total)
    : 0

  const items = [
    { label: "전체 프로젝트", value: `${total}개` },
    { label: "진행 중", value: `${active}개` },
    { label: "완료", value: `${done}개` },
    { label: "평균 진행률", value: `${average}%` },
  ]

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} size="sm">
          <CardHeader>
            <CardDescription>{item.label}</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {item.value}
            </CardTitle>
          </CardHeader>
        </Card>
      ))}
    </div>
  )
}

type ProjectActions = {
  counts: Map<string, { notes: number; links: number }>
  onEdit: (project: Project) => void
  onDelete: (project: Project) => void
  onOpenNotes: (projectId: string) => void
  onOpenLinks: (projectId: string) => void
}

function ProjectMenu({
  project,
  counts,
  onEdit,
  onDelete,
  onOpenNotes,
  onOpenLinks,
}: ProjectActions & { project: Project }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`${project.name} 작업 메뉴`}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => onOpenNotes(project.id)}>
            <NotebookPenIcon />
            노트 보기 ({counts.get(project.id)?.notes ?? 0})
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onOpenLinks(project.id)}>
            <LinkIcon />
            참고 자료 보기 ({counts.get(project.id)?.links ?? 0})
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => onEdit(project)}>
            <PencilIcon />
            수정
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => onDelete(project)}
          >
            <Trash2Icon />
            삭제
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** 시작일과 마감일, 마감까지 남은 날. 둘 다 정하지 않았으면 아무것도 보이지 않습니다. */
function ProjectDates({ project }: { project: Project }) {
  const { start_date: start, due_date: due } = project
  if (!start && !due) return null
  const left = dueLabel(project, todayString())
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground tabular-nums">
      {start && due
        ? `${start} ~ ${due}`
        : start
          ? `${start} 시작`
          : `${due} 마감`}
      {left && (
        <Badge variant={left.urgent ? "destructive" : "outline"}>
          {left.text}
        </Badge>
      )}
    </span>
  )
}

/** 휴대폰처럼 좁은 화면에서 표 대신 보여 주는 목록. */
function ProjectList({
  projects,
  ...actions
}: ProjectActions & { projects: Project[] }) {
  return (
    <ul className="divide-y md:hidden">
      {projects.map((project) => (
        <li
          key={project.id}
          className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 font-medium wrap-anywhere">
              {project.name}
            </span>
            <ProjectMenu project={project} {...actions} />
          </div>
          <ProjectDates project={project} />
          <div className="flex flex-wrap gap-1">
            <Badge variant={STATUS_BADGE[project.status]}>
              {STATUS_LABELS[project.status]}
            </Badge>
            <Badge variant={PRIORITY_BADGE[project.priority]}>
              우선순위 {PRIORITY_LABELS[project.priority]}
            </Badge>
            {project.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Progress
              value={project.progress}
              aria-label={`${project.name} 진행률`}
              className="flex-1"
            />
            <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
              {project.progress}%
            </span>
          </div>
          {project.notes && (
            <p className="line-clamp-2 text-xs whitespace-pre-line text-muted-foreground">
              {project.notes}
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}

function ProjectTable({
  projects,
  ...actions
}: ProjectActions & { projects: Project[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>프로젝트</TableHead>
          <TableHead>상태</TableHead>
          <TableHead>우선순위</TableHead>
          <TableHead>태그</TableHead>
          <TableHead>진행률</TableHead>
          <TableHead>
            <span className="sr-only">작업</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {projects.map((project) => (
          <TableRow key={project.id}>
            <TableCell className="max-w-72 whitespace-normal">
              <div className="flex flex-col gap-0.5">
                <span className="font-medium">{project.name}</span>
                <ProjectDates project={project} />
                {project.notes && (
                  <span className="line-clamp-2 text-xs whitespace-pre-line text-muted-foreground">
                    {project.notes}
                  </span>
                )}
              </div>
            </TableCell>
            <TableCell>
              <Badge variant={STATUS_BADGE[project.status]}>
                {STATUS_LABELS[project.status]}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge variant={PRIORITY_BADGE[project.priority]}>
                {PRIORITY_LABELS[project.priority]}
              </Badge>
            </TableCell>
            <TableCell>
              <div className="flex max-w-56 flex-wrap gap-1">
                {project.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </div>
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <Progress
                  value={project.progress}
                  aria-label={`${project.name} 진행률`}
                  className="w-24"
                />
                <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                  {project.progress}%
                </span>
              </div>
            </TableCell>
            <TableCell className="text-right">
              <ProjectMenu project={project} {...actions} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
