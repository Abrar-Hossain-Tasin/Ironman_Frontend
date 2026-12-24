'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Minus, Plus } from 'lucide-react'
import { FinishPicture } from '@/components/orders/finish-picture'
import { Dialog, Field, inputStyle, plainButton } from '@/components/ui/form'
import { apiFetch, endpoints } from '@/lib/api'
import { pieces } from '@/lib/orders'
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
  const { busy, run } = useAction()
  const count = Object.values(counted).reduce((sum, one) => sum + one, 0) + more.reduce((sum, one) => sum + one.quantity, 0)
  const isSame = more.length === 0 && lines.every((line) => counted[line.itemId] === line.pieces.length)

  useEffect(() => {
    apiFetch<PricingCell[]>(endpoints.pricing).then(setOffers, () => {})
  }, [])

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onOpened(
        await apiFetch<ShopOrder>(`/shop/orders/${order.orderId}/pieces`, {
          method: 'POST',
          body: {
            lines: Object.entries(counted).map(([itemId, quantity]) => ({ itemId, quantity })),
            more: more.map(({ clothingTypeId, serviceCategoryId, quantity }) => ({ clothingTypeId, serviceCategoryId, quantity, finish: 'fold', notes: null }))
          }
        })
      )
      onClose()
    }, isSame ? undefined : 'Saved. The office knows about the difference.')
  }

  return (
    <Dialog title={`Bag ${order.bagNumber}: count again`} save={busy ? 'Saving…' : isSame ? `All ${count} are there` : `Save: ${pieces(count)}`} busy={busy || count === 0} onSubmit={save} onClose={onClose}>
      {order.bagCount > 1 ? <p className="font-semibold text-ironman-navy">This order has {order.bagCount} bags.</p> : null}
      <ul className="space-y-3">
        {lines.map((line) => (
          <li key={line.itemId} className="flex items-center justify-between gap-3">
            <p className="text-gray-700">
              <strong className="text-ironman-navy">{line.clothing}</strong>, {line.service} <FinishPicture finish={line.finish} />
              {line.notes ? <span className="block text-sm">“{line.notes}”</span> : null}
              {counted[line.itemId] !== line.pieces.length ? <span className="block text-sm font-semibold text-ironman-red">{line.pieces.length} at the door</span> : null}
            </p>
            <Stepper label={`${line.clothing}, ${line.service}`} value={counted[line.itemId]} onChange={(value) => setCounted({ ...counted, [line.itemId]: value })} />
          </li>
        ))}
        {more.map((line, index) => (
          <li key={line.id} className="flex items-center justify-between gap-3">
            <p className="text-gray-700">
              <strong className="text-ironman-navy">{line.clothingTypeName}</strong>, {line.serviceCategoryName}
              <span className="block text-sm font-semibold text-ironman-red">not in the order</span>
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
        <p className="text-sm text-gray-700">
          At the door were {pieces(atTheDoor)}. What is not there counts as missing. What is too much waits until the customer has said yes.
        </p>
      )}
    </Dialog>
  )
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <button type="button" className={plainButton} aria-label={`One less: ${label}`} onClick={() => onChange(Math.max(0, value - 1))}>
        <Minus className="h-5 w-5" aria-hidden />
      </button>
      <span className="w-8 text-center text-xl font-bold text-ironman-navy">{value}</span>
      <button type="button" className={plainButton} aria-label={`One more: ${label}`} onClick={() => onChange(value + 1)}>
        <Plus className="h-5 w-5" aria-hidden />
      </button>
    </div>
  )
}
