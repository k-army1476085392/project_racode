import { daysBetween } from "@/lib/dates"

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
  /** 시작일과 마감일 (YYYY-MM-DD). 정하지 않았으면 null 이고, 예전에 저장한 기록에는 아예 없을 수 있습니다. */
  start_date?: string | null
  due_date?: string | null
  /** 이 프로젝트만 따로 정한 알림 날 (마감 며칠 전). null 이면 기본 설정, 빈 목록이면 알리지 않음. */
  remind_days?: number[] | null
  created_at: string
  updated_at: string
}

export type ProjectInput = Pick<
  Project,
  | "name"
  | "status"
  | "priority"
  | "tags"
  | "progress"
  | "notes"
  | "start_date"
  | "due_date"
  | "remind_days"
>

/** 프로젝트에서 고칠 수 있는 칸만 뽑습니다. 한 칸만 바꿔 저장할 때 씁니다. */
export function toProjectInput(project: Project): ProjectInput {
  return {
    name: project.name,
    status: project.status,
    priority: project.priority,
    tags: project.tags,
    progress: project.progress,
    notes: project.notes,
    start_date: project.start_date ?? null,
    due_date: project.due_date ?? null,
  }
}

/** 마감일이 시작일보다 앞서면 false. 둘 중 하나라도 없으면 true. */
export function datesInOrder(
  start: string | null | undefined,
  due: string | null | undefined
): boolean {
  return !start || !due || start <= due
}

/** 마감까지 남은 날. 끝난 프로젝트나 마감일이 없는 프로젝트는 null. */
export function dueLabel(
  project: Project,
  today: string
): { text: string; urgent: boolean } | null {
  if (!project.due_date || project.status === "done") return null
  const days = daysBetween(today, project.due_date)
  if (days < 0) return { text: `마감 ${-days}일 지남`, urgent: true }
  return { text: days === 0 ? "D-day" : `D-${days}`, urgent: days <= 3 }
}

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
