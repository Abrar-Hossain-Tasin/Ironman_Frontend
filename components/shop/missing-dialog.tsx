'use client'

import { useState } from 'react'
import { mainButton, plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { here } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import type { ShopLine, ShopPart } from '@/types'

/** One piece that may be the missing one. */
export type Miss = { id: string; tag: number | null; clothing: string; service: string }

export const missOf = (line: ShopLine, piece: { id: string; tag: number | null }): Miss => ({ id: piece.id, tag: piece.tag, clothing: line.clothing, service: line.service })

/** Those of a part. Without a tag nobody can tell the same clothes apart, so one of them stands for all. */
export const missesOf = (part: ShopPart) => part.lines.flatMap((line) => here(line).filter((piece, index, all) => piece.tag || index === all.findIndex((one) => !one.tag)).map((piece) => missOf(line, piece)))

type MissingDialogProps = { orderNumber: string; pieces: Miss[]; onDone: () => Promise<void> | void; onClose: () => void }

/** Which piece is missing? Nobody gets a message before the person has said which one. */
export function MissingDialog({ orderNumber, pieces, onDone, onClose }: MissingDialogProps) {
  const packs = useRight('PACK')
  const [chosen, setChosen] = useState<string | null>(null)
  const [isTagAsked, setIsTagAsked] = useState(false)
  const { busy, run } = useAction()
  const missing = pieces.length === 1 ? pieces[0] : pieces.find((piece) => piece.id === chosen)
  // Among shirts only the tag is needed, among shirts and trousers the name too
  const isMixed = new Set(pieces.map((piece) => `${piece.clothing}, ${piece.service}`)).size > 1

  function send() {
    if (!missing) return setIsTagAsked(true)
    void run(async () => {
      await apiFetch(`/shop/pieces/${missing.id}/missing`, { method: 'POST' })
      onClose()
      await onDone()
    }, 'The office, the owner and the customer know it now')
  }

  return (
    <Modal title="A piece is missing" onClose={onClose}>
      {pieces.length > 1 ? (
        <fieldset className="mb-4">
          <legend className="mb-2 font-bold">Which tag is not there? Look at the clothes on the table.</legend>
          <div className="flex flex-wrap gap-3">
            {pieces.map((piece) => (
              <button
                key={piece.id}
                type="button"
                aria-pressed={piece === missing}
                className="btn-plain min-h-14 min-w-16 flex-col text-xl"
                onClick={() => {
                  setChosen(piece.id)
                  setIsTagAsked(false)
                }}
              >
                <span>{piece.tag ?? 'without a tag'}</span>
                {isMixed ? <span className="text-sm font-normal">{piece.clothing}</span> : null}
              </button>
            ))}
          </div>
          {isTagAsked ? (
            <p role="alert" className="mt-2 font-bold text-bad">
              Please choose the tag.
            </p>
          ) : null}
        </fieldset>
      ) : null}
      {missing?.tag ? <p className="text-2xl font-bold">Tag {missing.tag}</p> : null}
      {missing || !isMixed ? (
        <p>
          1 × {(missing ?? pieces[0]).clothing}, {(missing ?? pieces[0]).service}, of {orderNumber}. The office, the owner and the customer get a message now, and the other pieces can go on. The customer pays for it only when it is found.
        </p>
      ) : null}
      {packs ? null : <p className="mt-2 font-bold">The shift lead gets a message too. If you find it later, give it to the packer or the shift lead.</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button type="button" className={plainButton} onClick={onClose}>
          I look again
        </button>
        <button type="button" className={mainButton} disabled={busy} onClick={send}>
          It is missing
        </button>
      </div>
    </Modal>
  )
}
