'use client'

import { useRef, useState } from 'react'
import { clearError, toast } from '@/lib/toast'

/** For buttons that send something: one at a time, and the person sees how it went. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  // A quick second tap comes before the button is grey
  const isWorking = useRef(false)

  /**
   * @param onRefused for a field that shows the reason too, because the message fades
   * @returns true, if it worked
   */
  async function run(work: () => Promise<unknown>, done?: string, onRefused?: (why: string) => void) {
    if (isWorking.current) return false
    isWorking.current = true
    setBusy(true)
    clearError()
    try {
      await work()
      if (done) toast.success(done)
      return true
    } catch (err) {
      const why = err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      toast.error(why)
      onRefused?.(why)
      return false
    } finally {
      isWorking.current = false
      setBusy(false)
    }
  }

  return { busy, run }
}
