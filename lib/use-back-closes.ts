import { useEffect, useRef } from 'react'

/**
 * The back button of the phone closes a box, and the page below it stays with everything that is typed.
 * Only for a box after which the person stays on the page: closing it goes one step back.
 */
export function useBackCloses(onClose: () => void) {
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    const box = Math.random().toString(36).slice(2)
    let isOpen = false
    // A moment later, because in development every effect runs twice
    const timer = window.setTimeout(() => {
      window.history.pushState({ box }, '')
      isOpen = true
    }, 0)
    const isHere = () => (window.history.state as { box?: string } | null)?.box === box
    const onBack = () => {
      if (!isOpen || isHere()) return
      isOpen = false
      close.current()
    }
    window.addEventListener('popstate', onBack)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('popstate', onBack)
      if (isOpen && isHere()) window.history.back()
    }
  }, [])
}
