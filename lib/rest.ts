import { useSyncExternalStore } from 'react'

/** Long enough for "did it go?" and a second tap, short enough for somebody with forty orders. */
export const REST = 2000

let isResting = false
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()
const tellAll = () => listeners.forEach((tell) => tell())
const whenRestChanges = (tell: () => void) => (listeners.add(tell), () => void listeners.delete(tell))

/**
 * After a step in the shop the list moves, and another order lies under the finger. A second tap in the same place would
 * finish or undo that one. So no step can be tapped for two seconds, on the whole page, because its lists push each other.
 */
export function rest() {
  isResting = true
  clearTimeout(timer)
  timer = setTimeout(() => {
    isResting = false
    tellAll()
  }, REST)
  tellAll()
}

/** @returns true while the page works or rests, so the button is off */
export function useRest(busy: boolean) {
  return useSyncExternalStore(whenRestChanges, () => isResting, () => false) || busy
}
