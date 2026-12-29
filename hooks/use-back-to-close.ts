import * as React from "react"

/**
 * 창이 열려 있을 때 휴대폰의 뒤로 가기를 누르면, 앱에서 나가지 않고 창만 닫습니다.
 * 창을 열 때 방문 기록을 하나 넣어 두고, 다른 방법으로 창을 닫으면 그 기록을 치웁니다.
 */
export function useBackToClose(open: boolean, onClose: () => void) {
  const close = React.useEffectEvent(onClose)

  React.useEffect(() => {
    if (!open) return
    let wentBack = false
    window.history.pushState(null, "")
    const onPopState = () => {
      wentBack = true
      close()
    }
    window.addEventListener("popstate", onPopState)
    return () => {
      window.removeEventListener("popstate", onPopState)
      if (!wentBack) window.history.back()
    }
  }, [open])
}
