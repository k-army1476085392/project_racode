"use client"

import * as React from "react"
import type { Session } from "@supabase/supabase-js"

import { AuthForm } from "@/components/auth-form"
import { ProjectDashboard } from "@/components/project-dashboard"
import { Spinner } from "@/components/ui/spinner"
import { createSupabaseStore, localStore } from "@/lib/store"
import { supabase } from "@/lib/supabase"

export function AppShell() {
  if (!supabase) {
    return <ProjectDashboard store={localStore} mode="local" />
  }
  return <CloudApp />
}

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

  if (!ready) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Spinner />
      </div>
    )
  }

  if (!session) {
    return <AuthForm client={client} />
  }

  return (
    <ProjectDashboard
      key={session.user.id}
      store={store}
      mode="cloud"
      userEmail={session.user.email}
      onSignOut={() => void client.auth.signOut()}
    />
  )
}
