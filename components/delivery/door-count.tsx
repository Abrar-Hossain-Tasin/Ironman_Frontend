'use client'

import { useEffect, useState } from 'react'
import { Check, Minus, Phone, Plus } from 'lucide-react'
import { bigMain, bigPlain } from '@/components/delivery/door-card'
import { FinishPicture } from '@/components/orders/finish-picture'
import { Field, inputStyle, plainButton } from '@/components/ui/form'
import { apiFetch, endpoints } from '@/lib/api'
import { doorBill, useDoorAction, useSaved, whereAmI } from '@/lib/door'
import { pieces } from '@/lib/orders'
import { cn, formatBdt, latinDigits } from '@/lib/utils'
import type { DoorStop, Finish, PricingCell, ShopNumbersResponse } from '@/types'

type MoreLine = { clothingTypeId: string; serviceCategoryId: string; clothing: string; service: string; unitPrice: number; quantity: number; finish: Finish }

type Draft = {
  /** By line. A line that is missing was not counted yet. */
  counted: Record<string, number>
  more: MoreLine[]
  bagNumber: string
  bagCount: number
  isAsking: boolean
}

type DoorCountProps = { door: DoorStop; onDone: (door: DoorStop) => void; onBack: () => void }

/** First he counts, then the customer looks at the same phone and says yes to the pieces and the total. */
export function DoorCount({ door, onDone, onBack }: DoorCountProps) {
  const [draft, save] = useSaved<Draft>(`ironman-count-${door.stop.id}`, { counted: {}, more: [], bagNumber: '', bagCount: 1, isAsking: false })
  const [shopPhone, setShopPhone] = useState<string | null>(null)
  const [pricing, setPricing] = useState<PricingCell[]>([])
  const { busy, send } = useDoorAction((next) => {
    save(null)
    onDone(next)
  })

  useEffect(() => {
    apiFetch<ShopNumbersResponse>(endpoints.shopNumbers).then((numbers) => setShopPhone(numbers.shopPhone), () => {})
    apiFetch<PricingCell[]>(endpoints.pricing).then(setPricing, () => {})
  }, [])

  const change = (part: Partial<Draft>) => save({ ...draft, ...part })
  const lines = [
    ...door.lines.map((line) => ({ key: line.itemId, clothing: line.clothing, service: line.service, unitPrice: line.unitPrice, booked: line.quantity, quantity: draft.counted[line.itemId], finish: line.finish, notes: line.notes })),
    ...draft.more.map((line, index) => ({ key: `more-${index}`, clothing: line.clothing, service: line.service, unitPrice: line.unitPrice, booked: 0, quantity: line.quantity, finish: line.finish, notes: null }))
  ]
  const missing = lines.filter((line) => line.quantity === undefined).length
  const count = lines.reduce((sum, line) => sum + (line.quantity ?? 0), 0)
  const bill = doorBill(door, lines.map((line) => ({ quantity: line.quantity ?? line.booked, unitPrice: line.unitPrice })))
  const isComplete = missing === 0 && count > 0 && /^[A-Za-z0-9-]{1,12}$/.test(draft.bagNumber)

  function setQuantity(key: string, quantity: number) {
    const next = Math.max(0, Math.min(500, quantity))
    if (!key.startsWith('more-')) return change({ counted: { ...draft.counted, [key]: next } })
    const place = Number(key.slice(5))
    change({ more: next === 0 ? draft.more.filter((_, index) => index !== place) : draft.more.map((line, index) => (index === place ? { ...line, quantity: next } : line)) })
  }

  async function agree(agreedName: string, slipNumber: string | null) {
    await send(
      `/delivery/stops/${door.stop.id}/count`,
      {
        lines: door.lines.map((line) => ({ itemId: line.itemId, quantity: draft.counted[line.itemId] })),
        more: draft.more.map(({ clothingTypeId, serviceCategoryId, quantity, finish }) => ({ clothingTypeId, serviceCategoryId, quantity, finish, notes: null })),
        total: bill.total,
        agreedName,
        agreedHow: slipNumber ? 'slip' : 'phone',
        slipNumber,
        bagNumber: draft.bagNumber,
        bagCount: draft.bagCount,
        ...(await whereAmI())
      },
      `Collected: bag ${draft.bagNumber}`
    )
  }

  const callShop = shopPhone ? (
    <a href={`tel:${shopPhone}`} className={`${plainButton} inline-flex w-full items-center justify-center gap-2`}>
      <Phone className="h-4 w-4" aria-hidden />
      The counts differ: call the shop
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
    <section className="mx-auto max-w-xl rounded-lg bg-white text-ironman-navy shadow-soft" aria-label="Count the clothes">
      <div className="space-y-4 p-4">
        <h2 className="text-2xl font-bold">Count with {door.stop.place?.contactName}</h2>
        <ul className="space-y-3">
          {lines.map((line) => (
            <li key={line.key} className={cn('rounded-lg border-2 p-3', line.quantity === undefined ? 'border-ironman-navy-100' : 'border-green-700')}>
              <p className="text-lg font-bold">
                {line.clothing}, {line.service}
              </p>
              <p className="text-gray-700">
                {line.booked ? `${line.booked} booked. ` : 'Not booked. '}
                <FinishPicture finish={line.finish} />
              </p>
              {line.notes ? <p className="text-gray-700">“{line.notes}”</p> : null}
              <div className="mt-2 grid grid-cols-[64px_1fr_64px] gap-2">
                <RoundButton label={`One less: ${line.clothing}, ${line.service}`} onClick={() => setQuantity(line.key, (line.quantity ?? line.booked) - 1)}>
                  <Minus className="h-6 w-6" aria-hidden />
                </RoundButton>
                <button
                  type="button"
                  onClick={() => setQuantity(line.key, line.quantity ?? line.booked)}
                  aria-label={line.quantity === undefined ? `${line.booked} is right: ${line.clothing}, ${line.service}` : `Counted ${line.quantity}: ${line.clothing}, ${line.service}`}
                  className={cn('focus-ring flex min-h-16 items-center justify-center gap-2 rounded-lg text-3xl font-bold', line.quantity === undefined ? 'border-2 border-dashed border-ironman-navy' : 'bg-green-50')}
                >
                  {line.quantity === undefined ? (
                    <>
                      {line.booked} <span className="text-base font-semibold">tap if right</span>
                    </>
                  ) : (
                    <>
                      {line.quantity} <Check className="h-6 w-6 text-green-700" aria-hidden />
                    </>
                  )}
                </button>
                <RoundButton label={`One more: ${line.clothing}, ${line.service}`} onClick={() => setQuantity(line.key, (line.quantity ?? line.booked) + 1)}>
                  <Plus className="h-6 w-6" aria-hidden />
                </RoundButton>
              </div>
            </li>
          ))}
        </ul>

        {pricing.length ? (
          <Field label="Something else as well">
            <select
              className={inputStyle}
              value=""
              onChange={(event) => {
                const cell = pricing.find((one) => one.id === event.target.value)
                if (!cell) return
                const line = { clothingTypeId: cell.clothingTypeId, serviceCategoryId: cell.serviceCategoryId, clothing: cell.clothingTypeName, service: cell.serviceCategoryName, unitPrice: cell.price, quantity: 1, finish: 'fold' as const }
                change({ more: [...draft.more, line] })
              }}
            >
              <option value="">Choose, if it was not booked</option>
              {pricing.map((cell) => (
                <option key={cell.id} value={cell.id}>
                  {cell.clothingTypeName}, {cell.serviceCategoryName}, {formatBdt(cell.price)}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        <div className="grid grid-cols-[1fr_auto] items-end gap-3">
          <Field label="Number on the bag">
            <input
              className={`${inputStyle} text-2xl font-bold`}
              value={draft.bagNumber}
              inputMode="numeric"
              autoComplete="off"
              onChange={(event) => change({ bagNumber: latinDigits(event.target.value).trim().toUpperCase() })}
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

      <div className="sticky bottom-0 space-y-3 rounded-b-lg border-t border-ironman-navy-100 bg-white p-4">
        <p className="flex justify-between text-xl font-bold">
          <span>{missing ? `${missing} ${missing === 1 ? 'line' : 'lines'} left to count` : pieces(count)}</span>
          <span>{formatBdt(bill.total)}</span>
        </p>
        <div className="grid grid-cols-[1fr_2fr] gap-3">
          <button type="button" className={bigPlain} onClick={onBack}>
            Back
          </button>
          <button type="button" className={bigMain} disabled={!isComplete} onClick={() => (change({ isAsking: true }), window.scrollTo({ top: 0 }))}>
            Show the customer
          </button>
        </div>
      </div>
    </section>
  )
}

function RoundButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="focus-ring flex min-h-16 items-center justify-center rounded-lg bg-ironman-navy text-white">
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
  const { place } = door.stop
  const names = [place?.contactName ?? '', ...(place?.people ?? [])].filter(Boolean)
  const [name, setName] = useState(names[0] ?? '')
  const [isOther, setOther] = useState(false)
  const [withSlip, setWithSlip] = useState(false)
  const [slip, setSlip] = useState('')
  const isDifferent = count !== door.pieces || total !== door.total

  return (
    <section className="mx-auto max-w-xl space-y-5 rounded-lg bg-white p-4 text-ironman-navy shadow-soft" aria-label="Do you agree?">
      <div>
        <h2 className="text-lg font-semibold">Is this right?</h2>
        <p className="text-4xl font-bold">{pieces(count)}</p>
        <p className="text-4xl font-bold">{formatBdt(total)}</p>
        {isDifferent ? (
          <p className="mt-1 text-lg">
            Booked were {pieces(door.pieces)} for {formatBdt(door.total)}.
          </p>
        ) : null}
        <p className="mt-1 text-gray-700">You pay when the clean clothes are back. After your yes, only you can change this.</p>
      </div>
      {children}

      <fieldset className="min-w-0">
        <legend className="font-bold">Who says yes?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {names.map((one) => (
            <NameButton key={one} label={one} active={!isOther && one === name} onClick={() => (setName(one), setOther(false))} />
          ))}
          <NameButton label="Somebody else" active={isOther} onClick={() => (setName(''), setOther(true))} />
        </div>
        {isOther ? (
          <div className="mt-3">
            <Field label="Name">
              <input className={inputStyle} value={name} maxLength={120} onChange={(event) => setName(event.target.value)} />
            </Field>
          </div>
        ) : null}
      </fieldset>

      {withSlip ? (
        <Field label="Number of the signed slip">
          <input className={`${inputStyle} text-2xl font-bold`} value={slip} maxLength={20} onChange={(event) => setSlip(latinDigits(event.target.value).trim().toUpperCase())} />
        </Field>
      ) : null}

      <div className="space-y-3">
        <button type="button" className={bigMain} disabled={busy || !name.trim() || (withSlip && !slip)} onClick={() => onAgree(name.trim(), withSlip ? slip : null)}>
          {busy ? 'Saving…' : withSlip ? 'The slip is signed' : 'Yes, this is right'}
        </button>
        <button type="button" className={bigPlain} disabled={busy} onClick={onBack}>
          No, count again
        </button>
        <button type="button" className="focus-ring tap-target w-full rounded font-semibold text-ironman-red" onClick={() => setWithSlip(!withSlip)}>
          {withSlip ? 'Say yes on this phone' : 'Sign on paper instead'}
        </button>
      </div>
    </section>
  )
}

function NameButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn('tap-target focus-ring rounded-lg border-2 px-4 py-2 text-lg font-semibold', active ? 'border-ironman-red bg-ironman-red-50' : 'border-ironman-navy-100')}
    >
      {label}
    </button>
  )
}
