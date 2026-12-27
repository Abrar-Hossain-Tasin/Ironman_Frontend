'use client'

import { useEffect, useState } from 'react'
import { Undo2 } from 'lucide-react'
import { plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import type { ShopOrder } from '@/types'

/** @property what how it stands there: "is washed" */
type Tapped = { partId: string; number: string; what: 'is washed' | 'is done' }

const MINUTES = 5

/** The last order that somebody has finished. A wrong tap can be taken back for a few minutes. */
export function useTakeBack() {
  const [last, setLast] = useState<Tapped | null>(null)
  useEffect(() => {
    if (!last) return
    const timer = setTimeout(() => setLast(null), MINUTES * 60_000)
    return () => clearTimeout(timer)
  }, [last])
  return { last, setLast }
}

export function TakeBack({ last, path, onDone }: { last: Tapped | null; path: string; onDone: () => void }) {
  const { busy, run } = useAction()
  if (!last) return null
  return (
    <div className="well mb-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <p className="font-bold">{last.what === 'is washed' ? `${last.number} is washed` : `${last.number} is done`}</p>
      <button
        type="button"
        disabled={busy}
        className={`${plainButton} min-h-12`}
        onClick={() => void run(async () => {
          await apiFetch<ShopOrder>(`/shop/parts/${last.partId}/${path}`, { method: 'POST' })
          onDone()
        }, 'It is on your list again')}
      >
        <Undo2 className="h-5 w-5" aria-hidden />
        That was a wrong tap
      </button>
    </div>
  )
}
