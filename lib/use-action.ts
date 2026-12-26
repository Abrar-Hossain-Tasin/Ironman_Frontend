'use client'

import { useState } from 'react'
import { toast } from '@/lib/toast'

/** For buttons that send something: one at a time, and the person sees how it went. */
export function useAction() {
  const [busy, setBusy] = useState(false)

  /** @returns true, if it worked */
  async function run(work: () => Promise<unknown>, done?: string) {
    if (busy) return false
    setBusy(true)
    try {
      await work()
      if (done) toast.success(done)
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      return false
    } finally {
      setBusy(false)
    }
  }

  return { busy, run }
}
