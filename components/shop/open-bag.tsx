'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { FinishPicture } from '@/components/orders/finish-picture'
import { Stepper } from '@/components/shop/stepper'
import { Dialog, Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { apiFetch, endpoints } from '@/lib/api'
import { pieces } from '@/lib/orders'
import { here, tagText } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import type { PricingCell, ShopOrder } from '@/types'

type OpenBagProps = { order: ShopOrder; onOpened: (order: ShopOrder) => void; onClose: () => void }

/** The second count. Mostly it is the same as at the door, so that is one tap. */
export function OpenBag({ order, onOpened, onClose }: OpenBagProps) {
  const lines = order.parts.flatMap((part) => part.lines)
  const atTheDoor = lines.reduce((sum, line) => sum + line.pieces.length, 0)
  const [counted, setCounted] = useState<Record<string, number>>(() => Object.fromEntries(lines.map((line) => [line.itemId, line.pieces.length])))
  const [more, setMore] = useState<(PricingCell & { quantity: number })[]>([])
  const [offers, setOffers] = useState<PricingCell[]>([])
  const [opened, setOpened] = useState<ShopOrder | null>(null)
  const { busy, run } = useAction()
  /** What was counted now, as long as the box is open */
  const [wasSame, setWasSame] = useState(true)
  const count = Object.values(counted).reduce((sum, one) => sum + one, 0) + more.reduce((sum, one) => sum + one.quantity, 0)
  const isSame = more.length === 0 && lines.every((line) => counted[line.itemId] === line.pieces.length)

  useEffect(() => {
    apiFetch<PricingCell[]>(endpoints.pricing).then(setOffers, () => {})
  }, [])

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const answer = await apiFetch<ShopOrder>(`/shop/orders/${order.orderId}/pieces`, {
        method: 'POST',
        body: {
          lines: Object.entries(counted).map(([itemId, quantity]) => ({ itemId, quantity })),
          more: more.map(({ clothingTypeId, serviceCategoryId, quantity }) => ({ clothingTypeId, serviceCategoryId, quantity, finish: 'fold', notes: null }))
        }
      })
      setOpened(answer)
      setWasSame(isSame)
      onOpened(answer)
    }, isSame ? undefined : 'Saved. The office knows about the difference.')
  }

  /** The wrong number was tapped. The office and the customer hear the right one as soon as it is counted. */
  function again() {
    void run(async () => {
      onOpened(await apiFetch<ShopOrder>(`/shop/orders/${order.orderId}/pieces/undo`, { method: 'POST' }))
      setOpened(null)
    }, 'The bag is closed again. Please count it once more')
  }

  if (opened) return <Tags order={opened} atTheDoor={wasSame ? null : atTheDoor} busy={busy} onAgain={again} onClose={onClose} />
  return (
    <Dialog title={`Bag ${order.bagNumber}: count again`} save={busy ? 'Saving…' : isSame ? `All ${count} are there` : `Save: ${pieces(count)}`} busy={busy || count === 0} onSubmit={save} onClose={onClose}>
      {order.bagCount > 1 ? <p className="font-bold">This order has {order.bagCount} bags.</p> : null}
      <ul className="space-y-3">
        {lines.map((line) => (
          <li key={line.itemId} className="flex items-center justify-between gap-3">
            <p>
              <strong>{line.clothing}</strong>, {line.service} <FinishPicture finish={line.finish} />
              {line.notes ? <span className="block text-sm typed">“{line.notes}”</span> : null}
              {counted[line.itemId] !== line.pieces.length ? <span className="block text-sm font-bold text-bad">{line.pieces.length} at the door</span> : null}
            </p>
            <Stepper label={`${line.clothing}, ${line.service}`} value={counted[line.itemId]} onChange={(value) => setCounted({ ...counted, [line.itemId]: value })} />
          </li>
        ))}
        {more.map((line, index) => (
          <li key={line.id} className="flex items-center justify-between gap-3">
            <p>
              <strong>{line.clothingTypeName}</strong>, {line.serviceCategoryName}
              <span className="block text-sm font-bold text-bad">not in the order</span>
            </p>
            <Stepper
              label={`${line.clothingTypeName}, ${line.serviceCategoryName}`}
              value={line.quantity}
              onChange={(value) => setMore(value === 0 ? more.filter((_, place) => place !== index) : more.map((one, place) => (place === index ? { ...one, quantity: value } : one)))}
            />
          </li>
        ))}
      </ul>
      {offers.length ? (
        <Field label="Something else in the bag">
          <select
            className={inputStyle}
            value=""
            onChange={(event) => {
              const cell = offers.find((one) => one.id === event.target.value)
              if (cell) setMore([...more, { ...cell, quantity: 1 }])
            }}
          >
            <option value="">Choose</option>
            {offers
              .filter((cell) => !more.some((one) => one.id === cell.id) && !lines.some((line) => line.clothing === cell.clothingTypeName && line.service === cell.serviceCategoryName))
              .map((cell) => (
                <option key={cell.id} value={cell.id}>
                  {cell.clothingTypeName}, {cell.serviceCategoryName}
                </option>
              ))}
          </select>
        </Field>
      ) : null}
      {isSame ? null : (
        <p className="text-sm text-muted">
          At the door were {pieces(atTheDoor)}. What is not there counts as missing. What is too much waits until the customer has said yes.
        </p>
      )}
    </Dialog>
  )
}

/** The numbers for the reusable tags. A piece keeps its number until it is packed. */
function Tags({ order, atTheDoor, busy, onAgain, onClose }: { order: ShopOrder; /** Null: it was the same */ atTheDoor: number | null; busy: boolean; onAgain: () => void; onClose: () => void }) {
  const lines = order.parts.flatMap((part) => part.lines).filter((line) => here(line).length)
  return (
    <Modal title={`${order.orderNumber.slice(-4)}: put on these tags`} onClose={onClose}>
      <ul className="space-y-4">
        {lines.map((line) => (
          <li key={line.itemId}>
            <p>
              {here(line).length} × <strong>{line.clothing}</strong>, {line.service} <FinishPicture finish={line.finish} />
              {line.notes ? <span className="block text-sm typed">“{line.notes}”</span> : null}
            </p>
            <p className="text-3xl font-bold">{tagText(here(line).map((piece) => piece.tag))}</p>
            {here(line).some((piece) => piece.needsPhoto) ? <p className="font-bold text-warn">Needs a photo before the work</p> : null}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted">Pieces of one line are the same, so it does not matter which one gets which number. The numbers also stand on the board.</p>
      {atTheDoor === null ? null : (
        <p className="note-warn mt-4 font-bold">
          <span className="block">You have counted {pieces(lines.reduce((sum, line) => sum + here(line).length, 0))}, and at the door were {atTheDoor}.</span>
          <span className="block font-normal">Was that a wrong tap? For 10 minutes you can count it again.</span>
        </p>
      )}
      <button type="button" className={`${mainButton} mt-4 w-full`} onClick={onClose}>
        All tags are on
      </button>
      <button type="button" className={`${plainButton} mt-3 w-full`} disabled={busy} onClick={onAgain}>
        Count it again
      </button>
    </Modal>
  )
}
