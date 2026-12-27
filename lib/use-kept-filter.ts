'use client'

import { useState } from 'react'

/**
 * What somebody has searched for stays with this entry of the browser's history. So the way back from an order finds the same
 * list again, and a tap in the menu begins with an empty one. It does not stand in the address: names and phone numbers would
 * be written into every log on the way.
 *
 * @param nothing every name with its empty value
 * @param asked what a link to this list wants to see first
 */
export function useKeptFilter<T extends Record<string, string>>(nothing: T, asked?: Partial<T>) {
  const [filter, setFilter] = useState<T>(() => ({ ...nothing, ...((typeof window !== 'undefined' && window.history.state?.filter) || asked) }))

  function change(next: T) {
    setFilter(next)
    window.history.replaceState({ ...window.history.state, filter: next }, '')
  }

  return [filter, change] as const
}
