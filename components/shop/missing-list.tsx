'use client'

import { useCallback, useEffect, useState } from 'react'
import { FoundPiece } from '@/components/shop/found-piece'
import { plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { lastPlaceText } from '@/lib/last-place'
import type { ShopOrder, SinglePiece } from '@/types'

/** What nobody finds. It can turn up weeks later, long after the parcel has left. */
export function MissingList({ orders, onChanged }: { orders: ShopOrder[]; onChanged: () => void }) {
  const [missing, setMissing] = useState<SinglePiece[]>([])
  const [found, setFound] = useState<SinglePiece | null>(null)

  const load = useCallback(async () => {
    setMissing(await apiFetch<SinglePiece[]>('/shop/missing-pieces').catch(() => []))
  }, [])
  // As often as the list above it
  useEffect(() => {
    void load()
  }, [load, orders])

  return (
    // The box keeps its place, also when the list behind it gets empty
    <>
      {missing.length ? <List missing={missing} onFound={setFound} /> : null}
      {found ? (
        <FoundPiece
          piece={found.piece}
          name={`${found.clothing}, ${found.service}`}
          orderNumber={found.order.orderNumber}
          onChanged={() => {
            void load()
            onChanged()
          }}
          onClose={() => setFound(null)}
        />
      ) : null}
    </>
  )
}

function List({ missing, onFound }: { missing: SinglePiece[]; onFound: (piece: SinglePiece) => void }) {
  return (
    <section className="card border-2 border-alarm p-5" aria-label="Missing pieces">
      <h3 className="text-lg font-bold text-bad">Please look for these: {missing.length}</h3>
      <ul className="lines mt-2">
        {missing.map((one) => {
          const { piece, order, clothing, service } = one
          return (
            <li key={piece.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <p>
                <strong className="block">{clothing}</strong>
                <span className="block text-sm">
                  {service}, {order.orderNumber}
                </span>
                {piece.tag ? <span className="block">Tag {piece.tag}</span> : null}
                {one.lastPlace && one.lastPerson ? <span className="block text-sm">{lastPlaceText(one.lastPlace, one.lastPerson)}</span> : null}
                {piece.mark === 'lost' ? <span className="block text-sm font-bold text-bad">Missing for too long. It counts as lost</span> : null}
              </p>
              <button type="button" className={plainButton} aria-label={`I have found it: ${clothing}, ${order.orderNumber}`} onClick={() => onFound(one)}>
                I have found it
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
