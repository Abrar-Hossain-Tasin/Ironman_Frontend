'use client'

import { useCallback, useEffect, useState } from 'react'
import { Undo2 } from 'lucide-react'
import { plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { clockText } from '@/lib/days'
import { partNames } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import type { JustDone, ShopOrder } from '@/types'

type TakeBackProps = {
  /** Where the list of what was just finished comes from. */
  list: '/shop/washing' | '/shop/my-work'
  what: 'washed' | 'ironed'
  /** The work of the page. Whenever it is loaded again, this list is too. */
  orders: ShopOrder[] | null
  onDone: () => void
}

/** What this person has finished in the last minutes. The shop keeps the list, so a wrong tap can be taken back after a reload too. */
export function TakeBack({ list, what, orders, onDone }: TakeBackProps) {
  const [done, setDone] = useState<JustDone[]>([])
  const [all, setAll] = useState(false)
  const { busy, run } = useAction()

  const load = useCallback(async () => setDone(await apiFetch<JustDone[]>(`${list}/just-done`).catch(() => [])), [list])
  useEffect(() => {
    void load()
  }, [load, orders])

  if (!done.length) return null
  return (
    <section className="well mb-5 px-4 py-2" aria-label="Just finished">
      <ul className="lines">
        {/* The newest is the one that was tapped by mistake. Ten of them would push the work off the screen */}
        {done.slice(0, all ? undefined : 1).map((one) => (
          <li key={one.partId} className="flex flex-wrap items-center justify-between gap-3 py-2">
            <p>
              <strong className="block">{one.started ? `${one.orderNumber} is in the machine` : what === 'washed' ? `${one.orderNumber} is washed` : `${one.orderNumber} is done`}</strong>
              {one.kind ? <span className="block text-sm">{partNames[one.kind]}</span> : null}
              <span className="block text-sm text-muted">Can be taken back until {clockText(one.until)}</span>
            </p>
            <button
              type="button"
              disabled={busy}
              className={`${plainButton} min-h-12`}
              aria-label={`That was a wrong tap: ${one.orderNumber}`}
              onClick={() =>
                void run(async () => {
                  try {
                    await apiFetch<ShopOrder>(`/shop/parts/${one.partId}/${what}/undo`, { method: 'POST' })
                  } finally {
                    await load()
                    onDone()
                  }
                }, 'It is on your list again')
              }
            >
              <Undo2 className="h-5 w-5" aria-hidden />
              That was a wrong tap
            </button>
          </li>
        ))}
      </ul>
      {done.length > 1 ? (
        <button type="button" className="btn-text" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Show only the last one' : done.length === 2 ? '1 more that was just finished' : `${done.length - 1} more that were just finished`}
        </button>
      ) : null}
    </section>
  )
}
