export { cn } from "cn"

/** 오류를 화면에 보일 말로 바꿉니다. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof Error)) return "알 수 없는 오류가 발생했습니다."
  // 인터넷이 끊기면 브라우저가 영어 문구를 줍니다 (크롬, 사파리, 파이어폭스 순).
  if (/Failed to fetch|Load failed|NetworkError/.test(error.message)) {
    return "인터넷에 연결되어 있는지 확인한 뒤 다시 시도해 주세요."
  }
  return error.message
}
