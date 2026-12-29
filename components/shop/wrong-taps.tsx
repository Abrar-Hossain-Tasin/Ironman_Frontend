'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Undo2 } from 'lucide-react'
import { plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { clockText } from '@/lib/days'
import { rest, useRest } from '@/lib/rest'
import { useAction } from '@/lib/use-action'
import type { WrongTap } from '@/types'

/** What can be tapped by mistake here: a bag taken in, a single piece finished, a piece sent back by the packer. */
const kinds = {
  bag: { list: '/shop/bags/just-received', undo: (id: string) => `/shop/orders/${id}/received/undo`, done: 'The delivery man has the bag again, and knows it' },
  done: { list: '/shop/single-pieces/just-done', undo: (id: string) => `/shop/pieces/${id}/done/undo`, done: 'It is on your list again' },
  sentBack: { list: '/shop/checks/just-sent-back', undo: (id: string) => `/shop/pieces/${id}/send-back/undo`, done: 'It is at the final check again' }
}

type WrongTapsProps = {
  kind: keyof typeof kinds
  /** The list of the page. Whenever it is loaded again, this one is too. */
  fresh: unknown
  onDone: () => Promise<void> | void
}

/** The own taps of the last ten minutes that can still be taken back. The shop keeps the list, so it is there after a reload too. See TakeBack for whole orders. */
export function WrongTaps({ kind, fresh, onDone }: WrongTapsProps) {
  const [taps, setTaps] = useState<WrongTap[] | null>(null)
  const { busy, run } = useAction()
  const isOff = useRest(busy)
  const { list, undo, done } = kinds[kind]

  const load = useCallback(async () => setTaps(await apiFetch<WrongTap[]>(list).catch(() => [])), [list])
  useEffect(() => {
    void load()
  }, [load, fresh])

  // In a long list the box is far out of sight after a tap. What was there when the page was opened does not move it
  const box = useRef<HTMLElement>(null)
  const known = useRef<string[] | null>(null)
  useEffect(() => {
    if (!taps) return
    if (known.current && taps.some((tap) => !known.current?.includes(tap.id + tap.until))) box.current?.scrollIntoView({ block: 'nearest' })
    known.current = taps.map((tap) => tap.id + tap.until)
  }, [taps])

  if (!taps?.length) return null
  return (
    <section ref={box} className="well mb-5 scroll-mb-[calc(var(--menu,4rem)+1rem)] scroll-mt-28 px-4 py-2" aria-label="Just tapped">
      <ul className="lines">
        {taps.map((tap) => {
          const name = tap.bag ? `Bag ${tap.bag}` : `${tap.tag ? `Tag ${tap.tag}, ` : ''}${tap.clothing}`
          return (
            <li key={tap.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
              <div>
                <strong className="block">{name}</strong>
                <span className="block text-sm">{kind === 'bag' ? 'is in the shop' : kind === 'done' ? 'is done' : 'was sent back'}</span>
                <span className="block text-sm text-muted">{tap.orderNumber}</span>
                <span className="block text-sm text-muted">Can be taken back until {clockText(tap.until)}</span>
              </div>
              <button
                type="button"
                disabled={isOff}
                className={`${plainButton} min-h-12`}
                aria-label={`That was a wrong tap: ${name}`}
                onClick={() =>
                  void run(async () => {
                    try {
                      await apiFetch(undo(tap.id), { method: 'POST' })
                    } finally {
                      await load()
                      await onDone()
                      rest() // another one can stand in its place now
                    }
                  }, done)
                }
              >
                <Undo2 className="h-5 w-5" aria-hidden />
                That was a wrong tap
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
