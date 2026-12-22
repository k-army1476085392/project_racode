"use client"

import * as React from "react"
import type { SupabaseClient } from "@supabase/supabase-js"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

type Mode = "sign-in" | "sign-up"

export function AuthForm({ client }: { client: SupabaseClient }) {
  const [mode, setMode] = React.useState<Mode>("sign-in")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [notice, setNotice] = React.useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)
    setNotice(null)

    if (mode === "sign-in") {
      const { error } = await client.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } else {
      const { data, error } = await client.auth.signUp({ email, password })
      if (error) setError(error.message)
      else if (!data.session)
        setNotice("확인 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인해 주세요.")
    }
    setPending(false)
  }

  const isSignIn = mode === "sign-in"

  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{isSignIn ? "로그인" : "회원가입"}</CardTitle>
          <CardDescription>
            프로젝트 현황은 계정별로 클라우드에 저장됩니다.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            id="auth-form"
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="auth-email">이메일</FieldLabel>
                <Input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="auth-password">비밀번호</FieldLabel>
                <Input
                  id="auth-password"
                  type="password"
                  autoComplete={isSignIn ? "current-password" : "new-password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
            </FieldGroup>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {notice && (
              <Alert>
                <AlertDescription>{notice}</AlertDescription>
              </Alert>
            )}
          </form>
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
          <Button
            type="submit"
            form="auth-form"
            className="w-full"
            disabled={pending}
          >
            {pending && <Spinner data-icon="inline-start" />}
            {isSignIn ? "로그인" : "가입하기"}
          </Button>
          <Button
            type="button"
            variant="link"
            onClick={() => {
              setMode(isSignIn ? "sign-up" : "sign-in")
              setError(null)
              setNotice(null)
            }}
          >
            {isSignIn ? "계정이 없나요? 회원가입" : "이미 계정이 있나요? 로그인"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
