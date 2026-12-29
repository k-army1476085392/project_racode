// 마감 알림에서 화면과 서버가 함께 쓰는 값들.

export type ReminderSettings = {
  /** 마감 며칠 전에 알릴지. 0 은 마감 당일. */
  days: number[]
  /** 몇 시에 알릴지 (0–23, 한국 시간). */
  hour: number
}

/** 따로 정하지 않았을 때: 한 달, 일주일, 하루 전 오전 9시. */
export const DEFAULT_REMINDERS: ReminderSettings = { days: [30, 7, 1], hour: 9 }

/** 며칠 전까지 정할 수 있는지. */
export const MAX_REMINDER_DAYS = 365

/** 겹치는 날을 빼고, 먼 날부터 늘어놓습니다. */
export function sortDays(days: number[]): number[] {
  return [...new Set(days)].sort((a, b) => b - a)
}

/** "한 달 전", "일주일 전", "하루 전", "당일", "3일 전" */
export function daysLabel(days: number): string {
  if (days === 0) return "당일"
  if (days === 1) return "하루 전"
  if (days === 7) return "일주일 전"
  if (days === 30) return "한 달 전"
  return `${days}일 전`
}

/** "오전 9시", "오후 1시" */
export function hourLabel(hour: number): string {
  return `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}시`
}

/** 기기로 보내는 알림. 받은 기기의 public/sw.js 가 화면에 띄웁니다. */
export type PushMessage = {
  body: string
  /** 같은 tag 의 알림은 쌓이지 않고 새것으로 바뀝니다. */
  tag: string
} & (
  | { title: string }
  /** 마감일(YYYY-MM-DD)을 보내면 "내일이 마감일입니다" 같은 제목을 기기가 붙입니다. */
  | { dueDate: string }
)

/** 알림 서버들: 크롬·삼성 인터넷(구글), 시험판 크롬(구글), 파이어폭스, 사파리, 엣지 */
const PUSH_HOSTS =
  /^(fcm\.googleapis\.com|jmt17\.google\.com|.+\.push\.services\.mozilla\.com|.+\.push\.apple\.com|.+\.notify\.windows\.com)$/

/** 브라우저 회사의 알림 서버 주소인지. 다른 주소로는 보내지 않습니다. */
export function isPushService(endpoint: string): boolean {
  try {
    const url = new URL(endpoint)
    return url.protocol === "https:" && PUSH_HOSTS.test(url.hostname)
  } catch {
    return false
  }
}
