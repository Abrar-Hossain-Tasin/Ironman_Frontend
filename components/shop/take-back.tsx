'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Undo2 } from 'lucide-react'
import { plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { clockText } from '@/lib/days'
import { partNames } from '@/lib/orders'
import { REST, rest, useRest } from '@/lib/rest'
import { useAction } from '@/lib/use-action'
import { cn } from '@/lib/utils'
import type { JustDone, ShopOrder } from '@/types'

/**
 * Where the box "That was a wrong tap" stands: at the top, and after a tap in the place of the card that is gone. In a long
 * list the top is far out of sight. It takes the whole room of the card, so the next one does not move under the finger.
 *
 * @param rows the names of the cards, as they stand on the page. Each card has its own as data-card, and gets another one
 *             when it moves to another list
 */
export function useBoxPlace(rows: string[]) {
  const [last, setLast] = useState<{ from: string[]; tap: number; height: number }>({ from: [], tap: 0, height: 0 })
  const height = useRef(0)
  return {
    tap: last.tap,
    /** The room of the card that is gone. None if it is still there, or there again */
    room: last.from.length && !rows.includes(last.from[0]) ? last.height : 0,
    /** Before the tap is sent, while the card is still there */
    measure: (id: string) => {
      height.current = document.querySelector<HTMLElement>(`[data-card="${id}"]`)?.offsetHeight ?? 0
    },
    /** The box stands before this card. 'top' before the first tap, 'end' if no card is left behind it */
    before: last.tap === 0 ? 'top' : (last.from.find((id) => rows.includes(id)) ?? 'end'),
    /** After the tap has gone through. The rows are still those of the moment of the tap */
    finished: (id: string) => setLast((now) => ({ from: rows.slice(rows.indexOf(id)), tap: now.tap + 1, height: height.current })),
  }
}

type TakeBackProps = {
  /** Where the list of what was just finished comes from. */
  list: '/shop/washing' | '/shop/stains' | '/shop/my-work' | '/shop/checks'
  what: 'washed' | 'cleaned' | 'ironed' | 'ready'
  /** The work of the page. Whenever it is loaded again, this list is too. */
  orders: ShopOrder[] | null
  /** The number of the tap, see {@link useBoxPlace}. After a tap the box comes into sight */
  tap: number
  room: number
  onDone: () => void
}

/** What this person has finished in the last minutes. The shop keeps the list, so a wrong tap can be taken back after a reload too. */
export function TakeBack({ list, what, orders, tap, room, onDone }: TakeBackProps) {
  const [done, setDone] = useState<JustDone[] | null>(null)
  const [all, setAll] = useState(false)
  const { busy, run } = useAction()
  const isOff = useRest(busy)
  // The place of the card, until a second tap can do no harm any more. A moment before the buttons can be tapped again, so nothing moves under a finger
  const [isKept, setIsKept] = useState(true)
  useEffect(() => {
    const timer = setTimeout(() => setIsKept(false), REST - 400)
    return () => clearTimeout(timer)
  }, [])
  const height = isKept ? room : 0
  // After the page is opened again the work comes first, and this is one line
  const [isOpen, setIsOpen] = useState(tap > 0)

  const load = useCallback(async () => setDone(await apiFetch<JustDone[]>(`${list}/just-done`).catch(() => [])), [list])
  useEffect(() => {
    void load()
  }, [load, orders])

  const box = useRef<HTMLUListElement>(null)
  const isThere = Boolean(done?.length)
  useEffect(() => {
    // Only as far as needed, so the page stands still if the box is in sight already
    if (tap > 0 && isThere) box.current?.scrollIntoView({ block: 'nearest' })
  }, [tap, isThere])

  if (!done?.length) return height ? <div style={{ minHeight: height }} /> : null
  if (!isOpen) return <WasItWrong count={done.length} onOpen={() => setIsOpen(true)} />
  return (
    <section style={{ minHeight: height }} className={cn('well px-4 py-2', tap === 0 && 'mb-5')} aria-label="Just finished">
      <ul ref={box} className="lines scroll-mb-[calc(var(--menu,4rem)+1rem)] scroll-mt-20">
        {/* The newest is the one that was tapped by mistake. Ten of them would push the work off the screen */}
        {done.slice(0, all ? undefined : 1).map((one) => (
          <li key={one.partId} className="flex flex-wrap items-center justify-between gap-3 py-2">
            <p>
              <strong className="block text-lg">{one.started ? `${one.orderNumber} is in the machine` : what === 'washed' ? `${one.orderNumber} is washed` : what === 'cleaned' ? `${one.orderNumber} is cleaned` : what === 'ready' ? `${one.orderNumber} is ready` : `${one.orderNumber} is done`}</strong>
              {one.clothes.length ? <span className="block text-sm">{one.clothes.map((cloth) => <span key={cloth.clothing} className="mr-3 inline-block">{`${cloth.pieces} × ${cloth.clothing}`}</span>)}</span> : null}
              {one.kind ? <span className="block text-sm">{partNames[one.kind]}</span> : null}
              <span className="block text-sm text-muted">Can be taken back until {clockText(one.until)}</span>
            </p>
            <button
              type="button"
              disabled={isOff}
              className={`${plainButton} min-h-12`}
              aria-label={`That was a wrong tap: ${one.orderNumber}`}
              onClick={() =>
                void run(async () => {
                  try {
                    await apiFetch<ShopOrder>(`/shop/parts/${one.partId}/${what}/undo`, { method: 'POST' })
                  } finally {
                    await load()
                    onDone()
                    rest() // the next one of these stands in its place now
                  }
                }, 'It is on your list again')
              }
            >
              <Undo2 className="h-5 w-5" aria-hidden />
              <span>{one.started ? 'Not in the machine yet' : what === 'washed' ? 'Not washed yet' : what === 'cleaned' ? 'Not cleaned yet' : what === 'ready' ? 'Not ready yet' : 'Not ironed yet'}</span>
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

/** One line instead of the whole box, for who opens the page to work. */
export function WasItWrong({ count, onOpen }: { count: number; onOpen: () => void }) {
  return (
    <p className="mb-5">
      <button type="button" className={`${plainButton} min-h-12`} onClick={onOpen}>
        <Undo2 className="h-5 w-5" aria-hidden />
        {`Was something a wrong tap? ${count}`}
      </button>
    </p>
  )
}
