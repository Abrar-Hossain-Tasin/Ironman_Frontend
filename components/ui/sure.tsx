'use client'

import type { ReactNode } from 'react'
import { Problem } from '@/components/ui/form'
import { useProblem } from '@/components/ui/problem'

/** A second yes inside a form, for something that looks like a mistake. Without it the form does not go on. */
export function Sure({ children }: { children: ReactNode }) {
  const { problem, watch } = useProblem()
  return (
    <div className="note-warn" {...watch}>
      <label className="tap-target flex items-center gap-3 font-bold">
        <input type="checkbox" required />
        <span>{children}</span>
      </label>
      <Problem text={problem} />
    </div>
  )
}
