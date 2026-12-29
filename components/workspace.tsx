"use client"

import * as React from "react"
import {
  CloudIcon,
  FileJsonIcon,
  FilePlusIcon,
  FolderOpenIcon,
  HardDriveIcon,
  LogOutIcon,
  RefreshCwIcon,
  UnplugIcon,
} from "lucide-react"

import { CalendarTab } from "@/components/calendar-tab"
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

type TabValue = "projects" | "calendar" | "notes" | "links"

function errorMessage(error: unknown) {
  if (!(error instanceof Error)) return "알 수 없는 오류가 발생했습니다."
  // 인터넷이 끊기면 브라우저가 영어 문구를 줍니다 (크롬, 사파리, 파이어폭스 순).
  if (/Failed to fetch|Load failed|NetworkError/.test(error.message)) {
    return "인터넷에 연결되어 있는지 확인한 뒤 다시 시도해 주세요."
  }
  return error.message
}

/** 동기화 폴더(구글 드라이브 등) 안의 파일에 저장하는 기능의 단추들. */
export type FileStorageControls = {
  /** 이 브라우저에서 파일 저장을 쓸 수 있는지 (PC용 크롬·엣지) */
  supported: boolean
  onCreateFile: () => void
  onOpenFile: () => void
  onDisconnect: () => void
}

type WorkspaceProps = {
  store: DataStore
  /** local: 이 브라우저 / file: 동기화 폴더의 파일 / cloud: Supabase */
  mode: "local" | "file" | "cloud"
  fileName?: string
  fileStorage?: FileStorageControls
  userEmail?: string
  onSignOut?: () => void
}

export function Workspace({
  store,
  mode,
  fileName,
  fileStorage,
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

  // 저장하거나 지울 때마다 올립니다. 다시 읽는 사이에 저장한 기록을 옛 목록으로 덮지 않으려고 씁니다.
  const changes = React.useRef(0)

  /** 기록을 다시 읽습니다. 다른 기기에서 바꾼 내용을 볼 때 씁니다. */
  const reload = React.useCallback(
    async (announce: boolean) => {
      const before = changes.current
      try {
        const loaded = await loadAll(store)
        if (changes.current === before) setData(loaded)
        setLoadError(null)
        if (announce) toast.add({ title: "기록을 다시 불러왔습니다." })
      } catch (error) {
        // 휴대폰을 막 켰을 때는 인터넷이 잠깐 끊겨 있곤 하므로, 저절로 읽다 실패하면 조용히 넘어갑니다.
        if (!announce && mode === "cloud") return
        toast.add({
          title: "기록을 다시 불러오지 못했습니다.",
          description: errorMessage(error),
          type: "error",
        })
      }
    },
    [store, mode]
  )

  // 파일이나 클라우드에 저장할 때는 이 창으로 돌아올 때마다 다시 읽습니다.
  React.useEffect(() => {
    if (mode === "local") return
    const refresh = () => {
      if (document.visibilityState === "visible") void reload(false)
    }
    window.addEventListener("focus", refresh)
    document.addEventListener("visibilitychange", refresh)
    return () => {
      window.removeEventListener("focus", refresh)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [mode, reload])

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
        changes.current++
        try {
          if (id) {
            const updated = await collection.update(id, input)
            changes.current++
            replace((rows) =>
              rows.map((row) => (row.id === updated.id ? updated : row))
            )
          } else {
            const created = await collection.create(input)
            changes.current++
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
        changes.current++
        try {
          await collection.remove(row.id)
          changes.current++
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
    <div className="mx-auto flex min-h-svh w-full max-w-6xl flex-col gap-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold">프로젝트 노트</h1>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {mode === "cloud" ? (
              <Badge variant="secondary">
                <CloudIcon data-icon="inline-start" />
                클라우드 저장
              </Badge>
            ) : mode === "file" ? (
              <Badge variant="secondary">
                <FileJsonIcon data-icon="inline-start" />
                파일에 저장 · {fileName}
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
        {mode !== "local" && (
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => void reload(true)}>
              <RefreshCwIcon data-icon="inline-start" />
              다시 불러오기
            </Button>
            {mode === "file" && fileStorage && (
              <Button variant="outline" onClick={fileStorage.onDisconnect}>
                <UnplugIcon data-icon="inline-start" />
                연결 끊기
              </Button>
            )}
            {onSignOut && (
              <Button variant="outline" onClick={onSignOut}>
                <LogOutIcon data-icon="inline-start" />
                로그아웃
              </Button>
            )}
          </div>
        )}
      </header>

      {mode === "local" && (
        <Alert>
          <HardDriveIcon />
          <AlertTitle>지금은 이 브라우저에만 저장됩니다</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            {fileStorage?.supported ? (
              <>
                <p>
                  구글 드라이브 폴더 안에 저장 파일을 두면 다른 PC에서도 같은
                  기록을 볼 수 있습니다. 처음이면 새 파일을 만들고, 다른 PC에서
                  이미 만들었다면 그 파일을 여세요.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={fileStorage.onCreateFile}>
                    <FilePlusIcon data-icon="inline-start" />새 저장 파일 만들기
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={fileStorage.onOpenFile}
                  >
                    <FolderOpenIcon data-icon="inline-start" />
                    기존 저장 파일 열기
                  </Button>
                </div>
              </>
            ) : (
              <p>
                구글 드라이브 폴더의 파일에 저장하는 기능은 PC용 크롬이나
                엣지에서만 쓸 수 있습니다.
              </p>
            )}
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
          <TabsList className="w-full sm:w-fit">
            <TabsTrigger value="projects" className="px-2 sm:px-3">
              프로젝트 {data.projects.length}
            </TabsTrigger>
            <TabsTrigger value="calendar" className="px-2 sm:px-3">
              달력
            </TabsTrigger>
            <TabsTrigger value="notes" className="px-2 sm:px-3">
              노트 {data.notes.length}
            </TabsTrigger>
            <TabsTrigger value="links" className="px-2 sm:px-3">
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

          <TabsContent value="calendar">
            <CalendarTab
              projects={data.projects}
              notes={data.notes}
              onSaveProject={projectActions.save}
              onSaveNote={noteActions.save}
              onDeleteNote={(note) => void noteActions.remove(note)}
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
