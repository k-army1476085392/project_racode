export type NoteKind = "learned" | "log" | "issue"

/** 엔지니어링 노트 한 건. 프로젝트에 묶을 수도, 묶지 않을 수도 있습니다. */
export type Note = {
  id: string
  project_id: string | null
  kind: NoteKind
  title: string
  body: string
  /** 기록한 날 (YYYY-MM-DD) */
  date: string
  created_at: string
  updated_at: string
}

export type NoteInput = Pick<
  Note,
  "project_id" | "kind" | "title" | "body" | "date"
>

/** 참고 자료(URL) 한 건. */
export type LinkItem = {
  id: string
  project_id: string | null
  title: string
  url: string
  memo: string
  created_at: string
  updated_at: string
}

export type LinkInput = Pick<LinkItem, "project_id" | "title" | "url" | "memo">

export const NOTE_KIND_LABELS: Record<NoteKind, string> = {
  learned: "배운 것",
  log: "작업 기록",
  issue: "문제 해결",
}

export const NOTE_KIND_ORDER: NoteKind[] = ["learned", "log", "issue"]

/** 오늘 날짜를 이 기기의 시간대 기준 YYYY-MM-DD 로 돌려줍니다. */
export function todayString(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${now.getFullYear()}-${month}-${day}`
}

/**
 * 입력한 주소를 정리합니다. "example.com" 처럼 앞부분이 빠지면 https:// 를 붙이고,
 * http/https 가 아닌 주소(javascript: 등)는 받지 않습니다.
 */
export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`
  try {
    const url = new URL(candidate)
    if (url.protocol !== "http:" && url.protocol !== "https:") return null
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return null
    return url.toString()
  } catch {
    return null
  }
}

/** 화면에 보여 줄 짧은 주소 (호스트 이름). */
export function urlHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return url
  }
}
