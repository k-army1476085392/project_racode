"use client"

import * as React from "react"
import {
  ExternalLinkIcon,
  LinkIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  SearchXIcon,
  Trash2Icon,
} from "lucide-react"

import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog"
import { LinkFormDialog } from "@/components/link-form-dialog"
import {
  ALL_PROJECTS,
  NO_PROJECT,
  ProjectSelect,
} from "@/components/project-select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  normalizeUrl,
  urlHost,
  type LinkInput,
  type LinkItem,
} from "@/lib/notes"
import type { Project } from "@/lib/projects"

type LinksTabProps = {
  links: LinkItem[]
  projects: Project[]
  /** 프로젝트 필터 (ALL_PROJECTS, NO_PROJECT 또는 프로젝트 id). 노트 탭과 함께 씁니다. */
  projectFilter: string
  onProjectFilterChange: (value: string) => void
  onSave: (input: LinkInput, id?: string) => Promise<boolean>
  onDelete: (link: LinkItem) => void
}

export function LinksTab({
  links,
  projects,
  projectFilter,
  onProjectFilterChange,
  onSave,
  onDelete,
}: LinksTabProps) {
  const [query, setQuery] = React.useState("")
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<LinkItem | null>(null)
  const [deleting, setDeleting] = React.useState<LinkItem | null>(null)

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
    return links
      .filter((link) =>
        activeProject === ALL_PROJECTS
          ? true
          : activeProject === NO_PROJECT
            ? link.project_id === null
            : link.project_id === activeProject
      )
      .filter(
        (link) =>
          !needle ||
          link.title.toLowerCase().includes(needle) ||
          link.url.toLowerCase().includes(needle) ||
          link.memo.toLowerCase().includes(needle)
      )
      .sort((a, b) => a.title.localeCompare(b.title, "ko"))
  }, [links, query, activeProject])

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(link: LinkItem) {
    setEditing(link)
    setFormOpen(true)
  }

  const nameOf = (link: LinkItem) =>
    link.project_id ? projectNames.get(link.project_id) : undefined

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="제목, 주소, 메모 검색"
          aria-label="참고 자료 검색"
          className="w-full sm:w-64"
        />
        <ProjectSelect
          includeAll
          projects={projects}
          value={activeProject}
          onValueChange={onProjectFilterChange}
          aria-label="프로젝트로 걸러 보기"
          className="w-56"
        />
        <Button onClick={openCreate} className="ml-auto">
          <PlusIcon data-icon="inline-start" />
          자료 추가
        </Button>
      </div>

      {links.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <LinkIcon />
            </EmptyMedia>
            <EmptyTitle>아직 참고 자료가 없습니다</EmptyTitle>
            <EmptyDescription>
              다시 찾아볼 문서나 강의 주소를 모아 두세요.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={openCreate}>
              <PlusIcon data-icon="inline-start" />
              자료 추가
            </Button>
          </EmptyContent>
        </Empty>
      ) : visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>조건에 맞는 참고 자료가 없습니다</EmptyTitle>
            <EmptyDescription>검색어나 필터를 바꿔 보세요.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              variant="outline"
              onClick={() => {
                setQuery("")
                onProjectFilterChange(ALL_PROJECTS)
              }}
            >
              필터 지우기
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <Card>
          <CardContent>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>자료</TableHead>
                    <TableHead>프로젝트</TableHead>
                    <TableHead>메모</TableHead>
                    <TableHead>
                      <span className="sr-only">작업</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((link) => {
                    const projectName = nameOf(link)
                    return (
                      <TableRow key={link.id}>
                        <TableCell className="max-w-80 whitespace-normal">
                          <LinkTitle link={link} />
                        </TableCell>
                        <TableCell>
                          {projectName && (
                            <Badge variant="outline">{projectName}</Badge>
                          )}
                        </TableCell>
                        <TableCell className="max-w-72 whitespace-normal text-muted-foreground">
                          {link.memo}
                        </TableCell>
                        <TableCell className="text-right">
                          <LinkMenu
                            link={link}
                            onEdit={openEdit}
                            onDelete={setDeleting}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            {/* 휴대폰처럼 좁은 화면에서는 표 대신 목록으로 보여 줍니다. */}
            <ul className="divide-y md:hidden">
              {visible.map((link) => {
                const projectName = nameOf(link)
                return (
                  <li
                    key={link.id}
                    className="flex items-start justify-between gap-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 flex-col items-start gap-1.5">
                      <LinkTitle link={link} />
                      {projectName && (
                        <Badge variant="outline" className="max-w-full shrink">
                          <span className="truncate">{projectName}</span>
                        </Badge>
                      )}
                      {link.memo && (
                        <p className="wrap-anywhere text-muted-foreground">
                          {link.memo}
                        </p>
                      )}
                    </div>
                    <LinkMenu
                      link={link}
                      onEdit={openEdit}
                      onDelete={setDeleting}
                    />
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      <LinkFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        link={editing}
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
        title="참고 자료를 삭제할까요?"
        description={`“${deleting?.title ?? ""}” 자료가 삭제되며 되돌릴 수 없습니다.`}
        onConfirm={() => {
          if (deleting) onDelete(deleting)
          setDeleting(null)
        }}
      />
    </div>
  )
}

function LinkTitle({ link }: { link: LinkItem }) {
  // http/https 주소만 누를 수 있는 링크로 만듭니다.
  const href = normalizeUrl(link.url)
  return (
    <div className="flex flex-col gap-0.5">
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium underline-offset-4 hover:underline"
        >
          <span className="wrap-anywhere">{link.title}</span>
          <ExternalLinkIcon
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-label="새 탭에서 열림"
          />
        </a>
      ) : (
        <span className="font-medium">{link.title}</span>
      )}
      <span className="text-xs text-muted-foreground">{urlHost(link.url)}</span>
    </div>
  )
}

function LinkMenu({
  link,
  onEdit,
  onDelete,
}: {
  link: LinkItem
  onEdit: (link: LinkItem) => void
  onDelete: (link: LinkItem) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`${link.title} 작업 메뉴`}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => onEdit(link)}>
            <PencilIcon />
            수정
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => onDelete(link)}
          >
            <Trash2Icon />
            삭제
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
