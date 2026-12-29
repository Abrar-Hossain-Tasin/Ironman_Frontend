import { useEffect, useRef } from 'react'
import { backCloses } from '@/lib/back-closes'
import { isApp } from '@/lib/phone'

let open: ReturnType<typeof backCloses> | null = null

/** "Back" of the browser closes a box, and the page below it stays with everything that is typed. The app has a button of its own for that, see phone.app.ts. */
export function useBackCloses(onBack: () => void) {
  const back = useRef(onBack)
  useEffect(() => {
    back.current = onBack
  })

  useEffect(() => {
    if (isApp) return
    let closed: (() => void) | null = null
    // A moment later, because in development every effect runs twice
    const timer = window.setTimeout(() => {
      open ??= backCloses(window)
      closed = open(() => back.current())
    }, 0)
    return () => {
      window.clearTimeout(timer)
      closed?.()
    }
  }, [])
}
