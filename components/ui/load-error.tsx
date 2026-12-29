'use client'

import { useState } from 'react'
import Link from 'next/link'
import { RotateCcw } from 'lucide-react'
import { useRefresh } from '@/lib/use-refresh'
import { cn } from '@/lib/utils'

/** What somebody looks for is not there, or belongs to somebody else. Trying again cannot help, so there is a way on. */
export function NotThere({ text, href, way }: { text: string; href: string; way: string }) {
  return (
    <div className="card space-y-4 p-6">
      <p className="font-bold">{text}</p>
      <Link href={href} className="btn-main">
        {way}
      </Link>
    </div>
  )
}

/** Something could not be loaded. A tap tries again, and so does the page itself: every few seconds, and when the internet is back. */
export function LoadError({ text, onRetry, className }: { text: string; onRetry: () => unknown; className?: string }) {
  const [busy, setBusy] = useState(false)
  useRefresh(onRetry, 15)

  async function again() {
    setBusy(true)
    await onRetry()
    setBusy(false)
  }

  return (
    <div className={cn('note-bad space-y-3 font-bold', className)}>
      <p>{text}</p>
      <button type="button" className="btn-plain" disabled={busy} onClick={() => void again()}>
        <RotateCcw className="h-5 w-5" aria-hidden />
        Try again
      </button>
    </div>
  )
}
