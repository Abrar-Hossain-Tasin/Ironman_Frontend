'use client'

import { useEffect, useState } from 'react'
import { Check, Minus, Phone, Plus } from 'lucide-react'
import { peopleAt, PersonChoice } from '@/components/delivery/person-choice'
import { FinishPicture } from '@/components/orders/finish-picture'
import { bigMain, bigPlain, Field, inputStyle, plainButton } from '@/components/ui/form'
import { endpoints } from '@/lib/api'
import { doorBill, useDoorAction, useSaved } from '@/lib/door'
import { pieces } from '@/lib/orders'
import { loadWithCopy } from '@/lib/saved-copy'
import { cn, formatBdt, latinDigits } from '@/lib/utils'
import type { DoorStop, Finish, PricingCell, ShopNumbersResponse } from '@/types'

type MoreLine = {
  clothingTypeId: string
  serviceCategoryId: string
  clothing: string
  service: string
  unitPrice: number
  quantity: number
  finish: Finish
}

type Draft = {
  /** By line. A line that is missing was not counted yet. */
  counted: Record<string, number>
  more: MoreLine[]
  bagNumber: string
  bagCount: number
  isAsking: boolean
}

type DoorCountProps = {
  door: DoorStop
  /** The bags that he carries for other orders, also those tapped without internet. The shop refuses a number twice. */
  usedBags?: string[]
  onDone: () => void
  onBack: () => void
}

/** First he counts, then the customer looks at the same phone and says yes to the pieces and the total. */
export function DoorCount({ door, usedBags = [], onDone, onBack }: DoorCountProps) {
  const [draft, save] = useSaved<Draft>(`ironman-count-${door.stop.id}`, {
    counted: {},
    more: [],
    bagNumber: '',
    bagCount: 1,
    isAsking: false
  })
  const [shopPhone, setShopPhone] = useState<string | null>(null)
  const [extra, setExtra] = useState('')
  const [pricing, setPricing] = useState<PricingCell[]>([])
  const { busy, send } = useDoorAction(door, () => {
    save(null)
    onDone()
  })

  useEffect(() => {
    loadWithCopy<ShopNumbersResponse>(endpoints.shopNumbers).then(
      (numbers) => setShopPhone(numbers.shopPhone),
      () => {}
    )
    loadWithCopy<PricingCell[]>(endpoints.pricing).then(setPricing, () => {})
  }, [])

  const change = (part: Partial<Draft>) => save({ ...draft, ...part })
  const lines = [
    ...door.lines.map((line) => ({
      key: line.itemId,
      clothing: line.clothing,
      service: line.service,
      unitPrice: line.unitPrice,
      booked: line.quantity,
      quantity: draft.counted[line.itemId],
      finish: line.finish,
      notes: line.notes
    })),
    ...draft.more.map((line, index) => ({
      key: `more-${index}`,
      clothing: line.clothing,
      service: line.service,
      unitPrice: line.unitPrice,
      booked: 0,
      quantity: line.quantity,
      finish: line.finish,
      notes: null
    }))
  ]
  const missing = lines.filter((line) => line.quantity === undefined).length
  const count = lines.reduce((sum, line) => sum + (line.quantity ?? 0), 0)
  const bill = doorBill(
    door,
    lines.map((line) => ({
      quantity: line.quantity ?? line.booked,
      unitPrice: line.unitPrice
    }))
  )
  const todo =
    missing > 0
      ? 'Count every line first: tap the number if it is right.'
      : count === 0
        ? 'Nothing is counted. Without clothes there is no pickup.'
        : !draft.bagNumber
          ? 'Write down the number on the bag.'
          : !/^[A-Za-z0-9-]{1,12}$/.test(draft.bagNumber)
            ? 'A bag number has only English letters and digits.'
            : usedBags.includes(draft.bagNumber)
              ? `Bag ${draft.bagNumber} is already on another order. Please look at the number on the bag again.`
              : null

  function setQuantity(key: string, quantity: number) {
    const next = Math.max(0, Math.min(500, quantity))
    if (!key.startsWith('more-')) return change({ counted: { ...draft.counted, [key]: next } })
    const place = Number(key.slice(5))
    change({
      more: next === 0 ? draft.more.filter((_, index) => index !== place) : draft.more.map((line, index) => (index === place ? { ...line, quantity: next } : line))
    })
  }

  async function agree(agreedName: string, slipNumber: string | null) {
    await send(
      'count',
      {
        lines: door.lines.map((line) => ({
          itemId: line.itemId,
          quantity: draft.counted[line.itemId]
        })),
        more: draft.more.map(({ clothingTypeId, serviceCategoryId, quantity, finish }) => ({
          clothingTypeId,
          serviceCategoryId,
          quantity,
          finish,
          notes: null
        })),
        total: bill.total,
        agreedName,
        agreedHow: slipNumber ? 'slip' : 'phone',
        slipNumber,
        bagNumber: draft.bagNumber,
        bagCount: draft.bagCount
      },
      `Collected: bag ${draft.bagNumber}`,
      true
    )
  }

  const callShop = shopPhone ? (
    <a href={`tel:${shopPhone}`} className={`${plainButton} min-h-12 w-full`}>
      <Phone className="h-5 w-5" aria-hidden />
      We do not agree: call the shop
    </a>
  ) : null

  if (draft.isAsking) {
    return (
      <AskForTheYes door={door} count={count} total={bill.total} busy={busy} onAgree={(name, slip) => void agree(name, slip)} onBack={() => change({ isAsking: false })}>
        <ul className="space-y-1 text-lg">
          {lines.map((line) => (
            <li key={line.key} className="flex justify-between gap-3">
              <span>
                <strong>{line.quantity}</strong> × {line.clothing}, {line.service}
              </span>
              <span className="whitespace-nowrap">{formatBdt((line.quantity ?? 0) * line.unitPrice)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-3">
            <span>Pickup and return</span>
            <span>{bill.delivery + bill.extraTrips > 0 ? formatBdt(bill.delivery + bill.extraTrips) : 'free'}</span>
          </li>
          {bill.sameDay > 0 ? (
            <li className="flex justify-between gap-3">
              <span>Back on the same day</span>
              <span>{formatBdt(bill.sameDay)}</span>
            </li>
          ) : null}
          {bill.discount + bill.credit > 0 ? (
            <li className="flex justify-between gap-3">
              <span>Discount</span>
              <span>− {formatBdt(bill.discount + bill.credit)}</span>
            </li>
          ) : null}
        </ul>
        {callShop}
      </AskForTheYes>
    )
  }

  return (
    <section className="max-w-xl" aria-label="Count the clothes">
      <div className="card space-y-5 p-5">
        <h2 className="text-xl font-bold">Count with {door.stop.place?.contactName}</h2>
        <ul className="lines border-y border-line">
          {lines.map((line) => (
            <li key={line.key} className="py-4">
              <p className="text-lg font-bold">
                {line.clothing}, {line.service}
              </p>
              <p>
                {line.booked ? `${line.booked} booked. ` : 'Not booked. '}
                <FinishPicture finish={line.finish} />
              </p>
              {line.notes ? <p className="typed">“{line.notes}”</p> : null}
              <div className="mt-3 grid grid-cols-[64px_1fr_64px] gap-3">
                <RoundButton label={`Remove one: ${line.clothing}, ${line.service}`} onClick={() => setQuantity(line.key, (line.quantity ?? line.booked) - 1)}>
                  <Minus className="h-6 w-6" aria-hidden />
                </RoundButton>
                <button
                  type="button"
                  onClick={() => setQuantity(line.key, line.quantity ?? line.booked)}
                  aria-label={line.quantity === undefined ? `${line.booked} tap if right: ${line.clothing}, ${line.service}` : `${line.quantity} counted: ${line.clothing}, ${line.service}`}
                  className={cn('flex min-h-16 items-center justify-center gap-2 rounded-btn border-2 px-2 text-3xl font-bold', line.quantity === undefined ? 'border-dashed border-alarm' : 'border-good bg-good-soft')}
                >
                  {line.quantity === undefined ? (
                    <>
                      {line.booked} <span className="min-w-0 text-base leading-tight">tap if right</span>
                    </>
                  ) : (
                    <>
                      {line.quantity} <Check className="h-6 w-6 text-good" aria-hidden />
                    </>
                  )}
                </button>
                <RoundButton label={`Add one: ${line.clothing}, ${line.service}`} onClick={() => setQuantity(line.key, (line.quantity ?? line.booked) + 1)}>
                  <Plus className="h-6 w-6" aria-hidden />
                </RoundButton>
              </div>
            </li>
          ))}
        </ul>

        {pricing.length ? (
          <Field label="Something else as well">
            <select className={inputStyle} value={extra} onChange={(event) => setExtra(event.target.value)}>
              <option value="">Choose, if it was not booked</option>
              {[...new Map(pricing.map((cell) => [cell.clothingTypeId, cell.clothingTypeName]))].map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
        {/* First the piece, then its work: one list with everything had 60 lines */}
        {extra ? (
          <div className="grid gap-2" role="group" aria-label="Which work?">
            {pricing
              .filter((one) => one.clothingTypeId === extra)
              .map((cell) => (
                <button
                  key={cell.id}
                  type="button"
                  className={`${plainButton} min-h-12 justify-between`}
                  onClick={() => {
                    const line = {
                      clothingTypeId: cell.clothingTypeId,
                      serviceCategoryId: cell.serviceCategoryId,
                      clothing: cell.clothingTypeName,
                      service: cell.serviceCategoryName,
                      unitPrice: cell.price,
                      quantity: 1,
                      finish: 'fold' as const
                    }
                    change({ more: [...draft.more, line] })
                    setExtra('')
                  }}
                >
                  <span>{cell.serviceCategoryName}</span>
                  <span>{formatBdt(cell.price)}</span>
                </button>
              ))}
          </div>
        ) : null}

        <div className="grid grid-cols-[1fr_auto] items-end gap-3">
          <Field label="Number on the bag">
            <input
              className={`${inputStyle} text-2xl font-bold`}
              value={draft.bagNumber}
              inputMode="numeric"
              autoComplete="off"
              onChange={(event) =>
                change({
                  bagNumber: latinDigits(event.target.value).trim().toUpperCase()
                })
              }
            />
          </Field>
          <Field label="Bags">
            <select className={`${inputStyle} text-lg`} value={draft.bagCount} onChange={(event) => change({ bagCount: Number(event.target.value) })}>
              {Array.from({ length: 10 }, (_, index) => (
                <option key={index} value={index + 1}>
                  {index + 1}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {callShop}
      </div>

      <div className="sticky bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 mt-6 space-y-2 rounded-xl bg-surface p-3 shadow-dock">
        <p className="flex justify-between gap-3 px-2 text-xl font-bold">
          <span>{missing ? `${missing} ${missing === 1 ? 'line' : 'lines'} left to count` : pieces(count)}</span>
          <span className="flex-none">{formatBdt(bill.total)}</span>
        </p>
        {todo && !missing ? <p className="px-2 text-sm font-bold text-warn">{todo}</p> : null}
        <div className="grid grid-cols-[1fr_2fr] gap-3">
          <button type="button" className={bigPlain} onClick={onBack}>
            Back
          </button>
          <button type="button" className={bigMain} disabled={todo !== null} onClick={() => (change({ isAsking: true }), window.scrollTo({ top: 0 }))}>
            Show the customer
          </button>
        </div>
      </div>
    </section>
  )
}

function RoundButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className={cn(bigPlain, 'px-0')}>
      {children}
    </button>
  )
}

type AskProps = {
  door: DoorStop
  count: number
  total: number
  busy: boolean
  onAgree: (name: string, slipNumber: string | null) => void
  onBack: () => void
  children: React.ReactNode
}

/** The customer reads this on the delivery man's phone. */
function AskForTheYes({ door, count, total, busy, onAgree, onBack, children }: AskProps) {
  const people = peopleAt(door.stop)
  const [name, setName] = useState(people[0] ?? '')
  const [withSlip, setWithSlip] = useState(false)
  const [slip, setSlip] = useState('')
  const isDifferent = count !== door.pieces || total !== door.total

  return (
    <section className="card max-w-xl space-y-5 p-5" aria-label="Do you confirm?">
      <div>
        <h2 className="text-lg">Is this right?</h2>
        <p className="text-4xl font-bold">{pieces(count)}</p>
        <p className="text-4xl font-bold">{formatBdt(total)}</p>
        {isDifferent ? (
          <p className="mt-1 text-lg">
            Your booking was for {pieces(door.pieces)}, {formatBdt(door.total)}.
          </p>
        ) : null}
        <p className="mt-1">You pay when your clean clothes are returned. Once you confirm, the total changes only with your approval.</p>
      </div>
      {children}

      <PersonChoice question="Confirmed by" people={people} name={name} onName={setName} />

      {withSlip ? (
        <Field label="Number of the signed slip">
          <input className={`${inputStyle} text-2xl font-bold`} value={slip} maxLength={20} onChange={(event) => setSlip(latinDigits(event.target.value).trim().toUpperCase())} />
        </Field>
      ) : null}

      {!name.trim() ? <p className="font-bold text-warn">Write down who says yes.</p> : withSlip && !slip ? <p className="font-bold text-warn">Write down the number of the slip.</p> : null}
      <div className="space-y-3">
        <button type="button" className={bigMain} disabled={busy || !name.trim() || (withSlip && !slip)} onClick={() => onAgree(name.trim(), withSlip ? slip : null)}>
          {busy ? 'Saving…' : withSlip ? 'The slip is signed' : 'Yes, this is right'}
        </button>
        <button type="button" className={bigPlain} disabled={busy} onClick={onBack}>
          No, count again
        </button>
        <button type="button" className="btn-text w-full" onClick={() => setWithSlip(!withSlip)}>
          {withSlip ? 'Confirm on this phone' : 'Sign on paper instead'}
        </button>
      </div>
    </section>
  )
}
