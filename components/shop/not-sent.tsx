'use client'

import { useState } from 'react'
import { PieceDialog } from '@/components/shop/piece-dialog'
import { mainButton, plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { apiFetch } from '@/lib/api'
import { unsent, type Unsent } from '@/lib/unsent'
import { useAction } from '@/lib/use-action'
import { useUnsentList } from '@/lib/use-unsent'
import type { ShopOrder, TaggedPieceResponse } from '@/types'

/** What was written down or photographed and is not sent. It stands above the lists, because the piece itself can be on another one by now. */
export function NotSent() {
  const list = useUnsentList()
  const [open, setOpen] = useState<{ order: ShopOrder; pieceId: string } | null>(null)
  const [leaving, setLeaving] = useState<Unsent | null>(null)
  const { busy, run } = useAction()

  /** As it is now, and without internet as it was then. */
  const look = (pieceId: string, then: ShopOrder) =>
    run(async () => setOpen({ order: await apiFetch<TaggedPieceResponse>(`/shop/pieces/${pieceId}`).then((one) => one.order, () => then), pieceId }))

  return (
    <>
      {list.length ? (
        <section className="note-warn mb-5" aria-label="Not sent yet">
          <h2 className="font-bold">Not sent yet. It is only on this device:</h2>
          <ul className="lines mt-1">
            {list.map((one) => (
              <li key={one.pieceId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0 flex-1 basis-40">
                  <span className="block font-bold">{one.name}</span>
                  <span className="block text-sm">
                    {one.photo ? <span className="block">A photo</span> : null}
                    {one.see ? <span className="block">What you have seen</span> : null}
                    {one.ask ? <span className="block">A question to the customer</span> : null}
                    {one.refuse ? <span className="block">Why we cannot do it</span> : null}
                  </span>
                </span>
                <span className="flex flex-wrap gap-2">
                  <button type="button" className={plainButton} disabled={busy} aria-label={`Look and send: ${one.name}`} onClick={() => void look(one.pieceId, one.order)}>
                    Look and send
                  </button>
                  <button type="button" className="btn-text" aria-label={`Throw it away: ${one.name}`} onClick={() => setLeaving(one)}>
                    Throw it away
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {leaving ? (
        <Modal title="Throw it away?" onClose={() => setLeaving(null)}>
          <p className="text-lg font-bold">{leaving.name}</p>
          <p className="mt-1">Nobody else has seen it. Thrown away, it is gone.</p>
          <div className="mt-5 flex flex-wrap justify-end gap-3">
            <button type="button" className={mainButton} onClick={() => setLeaving(null)}>
              No, keep it
            </button>
            <button
              type="button"
              className={plainButton}
              onClick={() => {
                unsent.keep(leaving, { see: undefined, ask: undefined, refuse: undefined, photo: undefined })
                setLeaving(null)
              }}
            >
              Yes, throw it away
            </button>
          </div>
        </Modal>
      ) : null}
      {open ? <PieceDialog key={open.pieceId} order={open.order} pieceId={open.pieceId} onChanged={() => {}} onClose={() => setOpen(null)} /> : null}
    </>
  )
}

type StillNotSentProps = { pieces: string[]; go: string; busy: boolean; onLook: () => void; onGo: () => void; onClose: () => void }

/** Asked once before the work is finished. Later the order is with somebody else, and nobody thinks of it any more. */
export function StillNotSent({ pieces, go, busy, onLook, onGo, onClose }: StillNotSentProps) {
  return (
    <Modal title="Something is not sent yet" onClose={onClose}>
      <p>You have chosen or written something for this piece, and nobody else has seen it:</p>
      <ul className="mt-2 text-lg font-bold">
        {pieces.map((piece) => (
          <li key={piece}>{piece}</li>
        ))}
      </ul>
      <div className="mt-5 grid gap-3">
        <button type="button" className={`${mainButton} min-h-14`} onClick={onLook}>
          Look and send
        </button>
        <button type="button" className={`${plainButton} min-h-14`} disabled={busy} onClick={onGo}>
          {go}
        </button>
      </div>
    </Modal>
  )
}
