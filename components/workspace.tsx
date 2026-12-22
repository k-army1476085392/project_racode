"use client"

import * as React from "react"
import { CloudIcon, HardDriveIcon, LogOutIcon } from "lucide-react"

import { LinksTab } from "@/components/links-tab"
import { NotesTab } from "@/components/notes-tab"
import { ALL_PROJECTS } from "@/components/project-select"
import { ProjectsTab } from "@/components/projects-tab"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import type { Project } from "@/lib/projects"
import { loadAll, type AppData } from "@/lib/seed"
import type { Collection, DataStore } from "@/lib/store"

type TabValue = "projects" | "notes" | "links"

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다."
}

type WorkspaceProps = {
  store: DataStore
  mode: "local" | "cloud"
  userEmail?: string
  onSignOut?: () => void
}

export function Workspace({
  store,
  mode,
  userEmail,
  onSignOut,
}: WorkspaceProps) {
  const [data, setData] = React.useState<AppData | null>(null)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [tab, setTab] = React.useState<TabValue>("projects")
  // 노트 탭과 참고 자료 탭이 함께 쓰는 프로젝트 필터
  const [projectFilter, setProjectFilter] = React.useState(ALL_PROJECTS)

  React.useEffect(() => {
    let cancelled = false
    loadAll(store)
      .then((loaded) => {
        if (!cancelled) setData(loaded)
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(errorMessage(error))
      })
    return () => {
      cancelled = true
    }
  }, [store])

  /** 한 종류의 기록을 저장·삭제하고, 화면의 목록과 알림을 함께 맞춥니다. */
  function actions<K extends keyof AppData, I>(
    field: K,
    collection: Collection<AppData[K][number], I>,
    label: string
  ) {
    type Row = AppData[K][number]
    const replace = (update: (rows: Row[]) => Row[]) =>
      setData((current) =>
        current
          ? { ...current, [field]: update(current[field] as Row[]) }
          : current
      )

    return {
      async save(input: I, id?: string) {
        try {
          if (id) {
            const updated = await collection.update(id, input)
            replace((rows) =>
              rows.map((row) => (row.id === updated.id ? updated : row))
            )
          } else {
            const created = await collection.create(input)
            replace((rows) => [created, ...rows])
          }
          toast.add({ title: `${label} 저장했습니다.`, type: "success" })
          return true
        } catch (error) {
          toast.add({
            title: "저장하지 못했습니다.",
            description: errorMessage(error),
            type: "error",
          })
          return false
        }
      },
      async remove(row: Row) {
        try {
          await collection.remove(row.id)
          replace((rows) => rows.filter((other) => other.id !== row.id))
          toast.add({ title: `${label} 삭제했습니다.` })
          return true
        } catch (error) {
          toast.add({
            title: "삭제하지 못했습니다.",
            description: errorMessage(error),
            type: "error",
          })
          return false
        }
      },
    }
  }

  const projectActions = actions("projects", store.projects, "프로젝트를")
  const noteActions = actions("notes", store.notes, "노트를")
  const linkActions = actions("links", store.links, "참고 자료를")

  async function deleteProject(project: Project) {
    const removed = await projectActions.remove(project)
    if (!removed) return
    // 저장소가 묶음을 풀어 두므로 화면의 목록도 똑같이 맞춥니다.
    const detach = <T extends { project_id: string | null }>(rows: T[]) =>
      rows.map((row) =>
        row.project_id === project.id ? { ...row, project_id: null } : row
      )
    setData((current) =>
      current
        ? {
            ...current,
            notes: detach(current.notes),
            links: detach(current.links),
          }
        : current
    )
  }

  function openForProject(next: TabValue, projectId: string) {
    setProjectFilter(projectId)
    setTab(next)
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-6xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold">프로젝트 노트</h1>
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
        {onSignOut && (
          <Button variant="outline" onClick={onSignOut}>
            <LogOutIcon data-icon="inline-start" />
            로그아웃
          </Button>
        )}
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

      {loadError ? (
        <Alert variant="destructive">
          <AlertTitle>기록을 불러오지 못했습니다</AlertTitle>
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      ) : data === null ? (
        <div className="flex flex-col gap-4" aria-busy="true">
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <Tabs
          value={tab}
          onValueChange={(value) => setTab(value as TabValue)}
          className="gap-6"
        >
          <TabsList>
            <TabsTrigger value="projects" className="px-3">
              프로젝트 {data.projects.length}
            </TabsTrigger>
            <TabsTrigger value="notes" className="px-3">
              노트 {data.notes.length}
            </TabsTrigger>
            <TabsTrigger value="links" className="px-3">
              참고 자료 {data.links.length}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="projects">
            <ProjectsTab
              projects={data.projects}
              notes={data.notes}
              links={data.links}
              onSave={projectActions.save}
              onDelete={(project) => void deleteProject(project)}
              onOpenNotes={(id) => openForProject("notes", id)}
              onOpenLinks={(id) => openForProject("links", id)}
            />
          </TabsContent>

          <TabsContent value="notes">
            <NotesTab
              notes={data.notes}
              projects={data.projects}
              projectFilter={projectFilter}
              onProjectFilterChange={setProjectFilter}
              onSave={noteActions.save}
              onDelete={(note) => void noteActions.remove(note)}
            />
          </TabsContent>

          <TabsContent value="links">
            <LinksTab
              links={data.links}
              projects={data.projects}
              projectFilter={projectFilter}
              onProjectFilterChange={setProjectFilter}
              onSave={linkActions.save}
              onDelete={(link) => void linkActions.remove(link)}
            />
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
