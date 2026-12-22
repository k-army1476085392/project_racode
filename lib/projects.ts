export type ProjectStatus = "planned" | "active" | "on_hold" | "done"
export type ProjectPriority = "high" | "medium" | "low"

export type Project = {
  id: string
  name: string
  status: ProjectStatus
  priority: ProjectPriority
  tags: string[]
  /** 0–100 */
  progress: number
  notes: string
  created_at: string
  updated_at: string
}

export type ProjectInput = Pick<
  Project,
  "name" | "status" | "priority" | "tags" | "progress" | "notes"
>

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  planned: "계획",
  active: "진행 중",
  on_hold: "보류",
  done: "완료",
}

export const PRIORITY_LABELS: Record<ProjectPriority, string> = {
  high: "높음",
  medium: "보통",
  low: "낮음",
}

export const STATUS_ORDER: ProjectStatus[] = [
  "planned",
  "active",
  "on_hold",
  "done",
]

export const PRIORITY_ORDER: ProjectPriority[] = ["high", "medium", "low"]

export function parseTags(text: string): string[] {
  const seen = new Set<string>()
  for (const raw of text.split(",")) {
    const tag = raw.trim()
    if (tag) seen.add(tag)
  }
  return [...seen]
}

export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, Math.round(value)))
}
