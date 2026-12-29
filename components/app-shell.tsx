"use client"

import * as React from "react"
import type { Session } from "@supabase/supabase-js"
import { FileJsonIcon } from "lucide-react"

import { AuthForm } from "@/components/auth-form"
import { RemindersProvider } from "@/components/reminders-provider"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { Workspace, type FileStorageControls } from "@/components/workspace"
import {
  createFileStore,
  forgetHandle,
  hasPermission,
  isFileStorageSupported,
  loadRememberedHandle,
  pickExistingFile,
  pickNewFile,
  readFile,
  rememberHandle,
  requestPermission,
  writeBrowserDataToFile,
  type SaveFileHandle,
} from "@/lib/file-store"
import { disablePush } from "@/lib/push"
import { createSupabaseStore, localStore } from "@/lib/store"
import { supabase } from "@/lib/supabase"

export function AppShell() {
  if (!supabase) {
    return <LocalApp />
  }
  return <CloudApp />
}

function FullScreenSpinner() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <Spinner />
    </div>
  )
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다."
}

// ---------------------------------------------------------------------------
// Supabase 없이: 이 브라우저, 또는 동기화 폴더 안의 파일에 저장
// ---------------------------------------------------------------------------

type FileState =
  | { status: "checking" }
  | { status: "browser" }
  /** 파일은 기억하고 있지만, 브라우저가 다시 허용을 받아야 하는 상태 */
  | { status: "locked"; handle: SaveFileHandle }
  | { status: "file"; handle: SaveFileHandle }

function LocalApp() {
  const [state, setState] = React.useState<FileState>({ status: "checking" })
  const [supported, setSupported] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    async function restore(): Promise<FileState> {
      if (!isFileStorageSupported()) return { status: "browser" }
      const handle = await loadRememberedHandle()
      if (!handle) return { status: "browser" }
      const granted = await hasPermission(handle).catch(() => false)
      return { status: granted ? "file" : "locked", handle }
    }
    void restore().then((next) => {
      if (cancelled) return
      setSupported(isFileStorageSupported())
      setState(next)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const handle =
    state.status === "file" || state.status === "locked" ? state.handle : null
  const fileStore = React.useMemo(
    () => (handle ? createFileStore(handle) : null),
    [handle]
  )

  async function connect(pick: () => Promise<SaveFileHandle | null>, isNew: boolean) {
    try {
      const picked = await pick()
      if (!picked) return
      if (!(await requestPermission(picked))) {
        toast.add({
          title: "파일을 읽고 쓸 수 있게 허용해야 연결됩니다.",
          type: "error",
        })
        return
      }
      // 새 파일이거나 빈 파일이면, 지금 이 브라우저에 있는 기록을 옮겨 적습니다.
      const existing = isNew ? null : await readFile(picked)
      if (!existing) await writeBrowserDataToFile(picked)
      await rememberHandle(picked)
      setState({ status: "file", handle: picked })
      toast.add({
        title: `${picked.name} 파일에 연결했습니다.`,
        description: existing
          ? "파일에 들어 있는 기록을 불러왔습니다."
          : "이 브라우저에 있던 기록을 파일에 옮겨 적었습니다.",
        type: "success",
      })
    } catch (error) {
      toast.add({
        title: "파일에 연결하지 못했습니다.",
        description: errorMessage(error),
        type: "error",
      })
    }
  }

  async function disconnect() {
    await forgetHandle().catch(() => undefined)
    setState({ status: "browser" })
  }

  async function unlock(locked: SaveFileHandle) {
    try {
      if (await requestPermission(locked)) {
        setState({ status: "file", handle: locked })
      }
    } catch (error) {
      toast.add({
        title: "파일을 열지 못했습니다.",
        description: errorMessage(error),
        type: "error",
      })
    }
  }

  if (state.status === "checking") return <FullScreenSpinner />

  if (state.status === "locked") {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>저장 파일 다시 열기</CardTitle>
            <CardDescription>
              브라우저를 새로 열면 파일을 읽고 쓰는 허용을 다시 받아야 합니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-2 font-medium">
            <FileJsonIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="wrap-anywhere">{state.handle.name}</span>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Button
              className="w-full"
              onClick={() => void unlock(state.handle)}
            >
              이 파일 열기
            </Button>
            <Button variant="link" onClick={() => void disconnect()}>
              연결을 끊고 이 브라우저에만 저장
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  const controls: FileStorageControls = {
    supported,
    onCreateFile: () => void connect(pickNewFile, true),
    onOpenFile: () => void connect(pickExistingFile, false),
    onDisconnect: () => void disconnect(),
  }

  if (state.status === "file" && fileStore) {
    return (
      <Workspace
        key={`file:${state.handle.name}`}
        store={fileStore}
        mode="file"
        fileName={state.handle.name}
        fileStorage={controls}
      />
    )
  }

  return (
    <Workspace
      key="browser"
      store={localStore}
      mode="local"
      fileStorage={controls}
    />
  )
}

// ---------------------------------------------------------------------------
// Supabase (클라우드)
// ---------------------------------------------------------------------------

function CloudApp() {
  const client = supabase!
  const [session, setSession] = React.useState<Session | null>(null)
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    // 구독하면 현재 세션(INITIAL_SESSION)이 바로 한 번 전달됩니다.
    const { data } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setReady(true)
    })
    return () => data.subscription.unsubscribe()
  }, [client])

  const store = React.useMemo(() => createSupabaseStore(client), [client])

  if (!ready) return <FullScreenSpinner />

  if (!session) {
    return <AuthForm client={client} />
  }

  async function signOut() {
    // 로그아웃한 기기로는 알림이 가지 않게 합니다.
    await disablePush(client).catch(() => undefined)
    await client.auth.signOut()
  }

  return (
    <RemindersProvider key={session.user.id} client={client}>
      <Workspace
        store={store}
        mode="cloud"
        userEmail={session.user.email}
        onSignOut={() => void signOut()}
      />
    </RemindersProvider>
  )
}
