'use client'

import { useRef, useState } from 'react'
import { clearError, toast } from '@/lib/toast'

/** For buttons that send something: one at a time, and the person sees how it went. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  // A quick second tap comes before the button is grey
  const isWorking = useRef(false)

  /** @returns true, if it worked */
  async function run(work: () => Promise<unknown>, done?: string) {
    if (isWorking.current) return false
    isWorking.current = true
    setBusy(true)
    clearError()
    try {
      await work()
      if (done) toast.success(done)
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      return false
    } finally {
      isWorking.current = false
      setBusy(false)
    }
  }

  return { busy, run }
}
