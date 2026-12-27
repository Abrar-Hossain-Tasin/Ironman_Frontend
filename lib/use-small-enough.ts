import { useEffect, useState } from 'react'

/**
 * A box that stays at the bottom while the page moves behind it must not cover the page. With large letters on a small
 * phone it would, and then it has to stand at the end of the page like everything else.
 *
 * @param part of the height of the window that it may take
 */
export function useSmallEnough<T extends HTMLElement>(part = 0.3) {
  const [element, setElement] = useState<T | null>(null) // it can come later than the page
  const [isSmall, setIsSmall] = useState(true)
  useEffect(() => {
    if (!element) return
    const look = () => setIsSmall(element.offsetHeight <= window.innerHeight * part)
    const watcher = new ResizeObserver(look)
    watcher.observe(element)
    window.addEventListener('resize', look)
    return () => {
      watcher.disconnect()
      window.removeEventListener('resize', look)
    }
  }, [element, part])
  return [setElement, isSmall] as const
}
