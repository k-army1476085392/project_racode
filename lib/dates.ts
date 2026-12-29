// 날짜는 모두 "YYYY-MM-DD" 글자로 다룹니다. 이 기기의 시간대 기준이고, 시각은 없습니다.

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"]

export function toDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

/** 오늘 날짜를 이 기기의 시간대 기준 YYYY-MM-DD 로 돌려줍니다. */
export function todayString(): string {
  return toDateString(new Date())
}

function parse(date: string) {
  const [year, month, day = 1] = date.split("-").map(Number)
  return new Date(year, month - 1, day)
}

/** from 에서 to 까지 며칠인지. to 가 앞선 날이면 음수입니다. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
}

/** "2026-12" 에서 n 달 뒤의 달. */
export function addMonths(month: string, n: number): string {
  const first = parse(month)
  return toDateString(
    new Date(first.getFullYear(), first.getMonth() + n, 1)
  ).slice(0, 7)
}

/** 달력 한 달치에 보일 날짜들. 일요일부터 시작하고, 빈칸은 앞뒤 달의 날짜로 채웁니다. */
export function monthDays(month: string): string[] {
  const first = parse(month)
  const year = first.getFullYear()
  const index = first.getMonth()
  const lead = first.getDay()
  const length = new Date(year, index + 1, 0).getDate()
  return Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, i) =>
    toDateString(new Date(year, index, 1 - lead + i))
  )
}

/** "2026년 12월" */
export function formatMonth(month: string): string {
  const first = parse(month)
  return `${first.getFullYear()}년 ${first.getMonth() + 1}월`
}

/** "12월 29일 화요일" */
export function formatDay(date: string): string {
  const day = parse(date)
  return `${day.getMonth() + 1}월 ${day.getDate()}일 ${WEEKDAYS[day.getDay()]}요일`
}

/** 오늘과 견준 말. "오늘", "내일", "3일 뒤", "어제", "3일 전" */
export function relativeDay(date: string, today: string): string {
  const days = daysBetween(today, date)
  if (days === 0) return "오늘"
  if (days === 1) return "내일"
  if (days === -1) return "어제"
  return days > 0 ? `${days}일 뒤` : `${-days}일 전`
}
