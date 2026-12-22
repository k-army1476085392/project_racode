"use client"

import * as React from "react"
import {
  CloudIcon,
  FolderKanbanIcon,
  HardDriveIcon,
  LogOutIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  SearchXIcon,
  Trash2Icon,
} from "lucide-react"

import { ProjectFormDialog } from "@/components/project-form-dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toast } from "@/components/ui/toast"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  PRIORITY_LABELS,
  PRIORITY_ORDER,
  STATUS_LABELS,
  STATUS_ORDER,
  type Project,
  type ProjectInput,
  type ProjectPriority,
  type ProjectStatus,
} from "@/lib/projects"
import { loadProjects } from "@/lib/seed"
import type { ProjectStore } from "@/lib/store"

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

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다."
}

type ProjectDashboardProps = {
  store: ProjectStore
  mode: "local" | "cloud"
  userEmail?: string
  onSignOut?: () => void
}

export function ProjectDashboard({
  store,
  mode,
  userEmail,
  onSignOut,
}: ProjectDashboardProps) {
  const [projects, setProjects] = React.useState<Project[] | null>(null)
  const [loadError, setLoadError] = React.useState<string | null>(null)

  const [query, setQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all")
  const [tagFilter, setTagFilter] = React.useState(ALL_TAGS)

  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Project | null>(null)
  const [deleting, setDeleting] = React.useState<Project | null>(null)

  React.useEffect(() => {
    let cancelled = false
    loadProjects(store)
      .then((list) => {
        if (!cancelled) setProjects(list)
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(errorMessage(error))
      })
    return () => {
      cancelled = true
    }
  }, [store])

  const allTags = React.useMemo(() => {
    const tags = new Set<string>()
    for (const project of projects ?? []) {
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
    return (projects ?? [])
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

  async function handleSubmit(input: ProjectInput) {
    try {
      if (editing) {
        const updated = await store.update(editing.id, input)
        setProjects((list) =>
          (list ?? []).map((p) => (p.id === updated.id ? updated : p))
        )
        toast.add({ title: "프로젝트를 저장했습니다.", type: "success" })
      } else {
        const created = await store.create(input)
        setProjects((list) => [created, ...(list ?? [])])
        toast.add({ title: "프로젝트를 만들었습니다.", type: "success" })
      }
      return true
    } catch (error) {
      toast.add({
        title: "저장하지 못했습니다.",
        description: errorMessage(error),
        type: "error",
      })
      return false
    }
  }

  async function handleDelete(project: Project) {
    try {
      await store.remove(project.id)
      setProjects((list) => (list ?? []).filter((p) => p.id !== project.id))
      toast.add({ title: "프로젝트를 삭제했습니다." })
    } catch (error) {
      toast.add({
        title: "삭제하지 못했습니다.",
        description: errorMessage(error),
        type: "error",
      })
    }
  }

  const hasProjects = (projects?.length ?? 0) > 0

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-6xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold">프로젝트 현황</h1>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {mode === "cloud" ? (
              <Badge variant="secondary">
                <CloudIcon data-icon="inline-start" />
                클라우드 저장
              </Badge>
            ) : (
              <Badge variant="outline">
                <HardDriveIcon data-icon="inline-start" />
                이 브라우저에만 저장
              </Badge>
            )}
            {userEmail && <span className="truncate">{userEmail}</span>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onSignOut && (
            <Button variant="outline" onClick={onSignOut}>
              <LogOutIcon data-icon="inline-start" />
              로그아웃
            </Button>
          )}
          <Button onClick={openCreate}>
            <PlusIcon data-icon="inline-start" />새 프로젝트
          </Button>
        </div>
      </header>

      {mode === "local" && (
        <Alert>
          <CloudIcon />
          <AlertTitle>클라우드 저장이 아직 연결되지 않았습니다</AlertTitle>
          <AlertDescription>
            지금은 이 브라우저에만 저장됩니다. Supabase 주소와 키를 .env.local
            파일에 넣고 다시 실행하면 로그인 후 클라우드에 저장됩니다.
          </AlertDescription>
        </Alert>
      )}

      {loadError && (
        <Alert variant="destructive">
          <AlertTitle>프로젝트를 불러오지 못했습니다</AlertTitle>
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      )}

      <SummaryCards projects={projects} />

      <Card>
        <CardHeader>
          <CardTitle>프로젝트</CardTitle>
          <CardDescription>
            우선순위가 높은 순, 그다음 최근에 수정한 순으로 보여 줍니다.
          </CardDescription>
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

          {projects === null && !loadError ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : !hasProjects ? (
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
            <ProjectTable
              projects={visible}
              onEdit={openEdit}
              onDelete={setDeleting}
            />
          )}
        </CardContent>
      </Card>

      <ProjectFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        project={editing}
        onSubmit={handleSubmit}
      />

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>프로젝트를 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleting?.name}” 프로젝트와 메모가 삭제되며 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleting) void handleDelete(deleting)
                setDeleting(null)
              }}
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function SummaryCards({ projects }: { projects: Project[] | null }) {
  const list = projects ?? []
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
              {projects === null ? <Skeleton className="h-8 w-16" /> : item.value}
            </CardTitle>
          </CardHeader>
        </Card>
      ))}
    </div>
  )
}

function ProjectTable({
  projects,
  onEdit,
  onDelete,
}: {
  projects: Project[]
  onEdit: (project: Project) => void
  onDelete: (project: Project) => void
}) {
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
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
