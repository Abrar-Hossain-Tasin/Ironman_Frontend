'use client'

import { useState } from 'react'
import { mainButton, plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import type { ShopOrder, ShopPiece } from '@/types'

type FoundPieceProps = {
  piece: ShopPiece
  /** "Shirt, Iron" */
  name: string
  orderNumber: string
  /** The lists have to be loaded again. Comes when the box is closed, so that it does not vanish with its line. */
  onChanged: () => void
  onClose: () => void
}

/** A missing piece has turned up. The customer hears it at once, so it is asked first, and a mistake can be taken back. */
export function FoundPiece({ piece, name, orderNumber, onChanged, onClose }: FoundPieceProps) {
  const [tag, setTag] = useState<number | null>(null)
  const { busy, run } = useAction()

  function found() {
    void run(async () => {
      const order = await apiFetch<ShopOrder>(`/shop/pieces/${piece.id}/found`, { method: 'POST' })
      setTag(order.parts.flatMap((part) => part.lines.flatMap((line) => line.pieces)).find((one) => one.id === piece.id)?.tag ?? 0)
    })
  }

  function close() {
    onChanged()
    onClose()
  }

  function takeBack() {
    void run(async () => {
      await apiFetch(`/shop/pieces/${piece.id}/missing`, { method: 'POST' })
      close()
    }, 'It is missing again. The office and the customer know it')
  }

  if (tag === null) {
    return (
      <Modal title="Is it found?" onClose={onClose}>
        <p className="text-lg font-bold">Do you have it in your hand?</p>
        <p className="mt-1">
          This is 1 × {name}, of order {orderNumber}
          {piece.tag ? `, with tag ${piece.tag}` : ''}.
        </p>
        <p className="mt-1">The office and the customer get a message now.</p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button type="button" className={plainButton} onClick={onClose}>
            I look again
          </button>
          <button type="button" className={mainButton} disabled={busy} onClick={found}>
            Yes, it is here
          </button>
        </div>
      </Modal>
    )
  }
  return (
    <Modal title="Found" onClose={close}>
      {tag && !piece.tag ? (
        <>
          <p>It had no tag yet. Put this tag on it now:</p>
          <p className="my-3 text-center text-5xl font-bold">{tag}</p>
        </>
      ) : null}
      <p>
        1 × {name}, of {orderNumber}. It goes on with its order.
      </p>
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button type="button" className={plainButton} disabled={busy} onClick={takeBack}>
          A mistake, it is not here
        </button>
        <button type="button" className={mainButton} disabled={busy} onClick={close}>
          {tag && !piece.tag ? 'The tag is on it' : 'Done'}
        </button>
      </div>
    </Modal>
  )
}
