'use client'

import { useEffect, useState } from 'react'
import { bigMain, bigPlain } from '@/components/delivery/door-card'
import { BigChoice, peopleAt, PersonChoice } from '@/components/delivery/person-choice'
import { Field, inputStyle } from '@/components/ui/form'
import { apiFetch, endpoints } from '@/lib/api'
import { useDoorAction, useSaved, whereAmI } from '@/lib/door'
import { bkashNumber, pieces } from '@/lib/orders'
import { formatBdt, latinDigits, localPhone } from '@/lib/utils'
import type { DoorStop, ShopNumbersResponse } from '@/types'

type How = 'cash' | 'bkash' | 'both' | 'later'
type Draft = { how: How | null; cash: string; transactionId: string; receivedBy: string; isAsking: boolean }

type DoorHandoverProps = { door: DoorStop; onDone: (door: DoorStop) => void; onBack: () => void }

/** First the money and the name, then one more question. One wrong touch delivers nothing. */
export function DoorHandover({ door, onDone, onBack }: DoorHandoverProps) {
  const { stop, due } = door
  const people = peopleAt(stop)
  const [draft, save] = useSaved<Draft>(`ironman-handover-${stop.id}`, { how: null, cash: '', transactionId: '', receivedBy: people[0] ?? '', isAsking: false })
  const [shopNumber, setShopNumber] = useState<string | null>(null)
  const [isNotPaid, setNotPaid] = useState(false)
  const { busy, send } = useDoorAction((next) => {
    save(null)
    onDone(next)
  })

  useEffect(() => {
    apiFetch<ShopNumbersResponse>(endpoints.shopNumbers).then((numbers) => setShopNumber(numbers.bkashNumber), () => {})
  }, [])

  const change = (part: Partial<Draft>) => save({ ...draft, ...part })
  const { how, transactionId } = draft
  const typed = Number(draft.cash || 0)
  const cash = how === 'cash' ? due : how === 'both' || how === 'later' ? typed : 0
  const bkash = how === 'bkash' ? due : how === 'both' ? due - typed : 0
  const rest = due === 0 ? 0 : due - cash - bkash
  const isRight =
    due === 0 ||
    (how === 'cash' ? true : how === 'bkash' ? bkashNumber.test(transactionId) : how === 'both' ? typed > 0 && typed < due && bkashNumber.test(transactionId) : how === 'later' && typed >= 0 && typed < due)

  async function handOver() {
    await send(
      `/delivery/stops/${stop.id}/handover`,
      { due, cash, bkash, transactionId: bkash > 0 ? transactionId : null, receivedBy: draft.receivedBy.trim(), ...(await whereAmI()) },
      `Delivered: ${door.orderNumber}`
    )
  }

  if (isNotPaid) {
    return (
      <section className={box} aria-label="Not paid">
        <h2 className="text-2xl font-bold">The customer cannot pay {formatBdt(due)}?</h2>
        <p className="text-lg">Then keep the parcel and bring it back to the shop. The office, the owner and the customer get a message, and the customer chooses a new time.</p>
        <button type="button" className={bigMain} disabled={busy} onClick={() => void send(`/delivery/stops/${stop.id}/not-paid`, {}, 'Saved. Please bring the parcel back to the shop.')}>
          Not paid, I keep the parcel
        </button>
        <button type="button" className={bigPlain} disabled={busy} onClick={() => setNotPaid(false)}>
          Back
        </button>
      </section>
    )
  }

  if (draft.isAsking && isRight) {
    return (
      <section className={box} aria-label="Is everything right?">
        <h2 className="text-2xl font-bold">Is everything right?</h2>
        <ul className="space-y-2 text-xl">
          {cash > 0 ? (
            <li>
              <strong>{formatBdt(cash)}</strong> in cash, you have it in your hand
            </li>
          ) : null}
          {bkash > 0 ? (
            <li>
              <strong>{formatBdt(bkash)}</strong> with bKash, number <strong>{transactionId}</strong>
            </li>
          ) : null}
          {rest > 0 ? (
            <li>
              <strong>{formatBdt(rest)}</strong> later, the owner allows it
            </li>
          ) : null}
          {due === 0 ? <li>Everything is paid already</li> : null}
          <li>
            The parcel with <strong>{pieces(door.pieces)}</strong> goes to <strong>{draft.receivedBy}</strong>
          </li>
        </ul>
        <button type="button" className={bigMain} disabled={busy} onClick={() => void handOver()}>
          {busy ? 'Saving…' : 'Yes, delivered'}
        </button>
        <button type="button" className={bigPlain} disabled={busy} onClick={() => change({ isAsking: false })}>
          No, change it
        </button>
      </section>
    )
  }

  return (
    <section className={box} aria-label="Hand over the parcel">
      <div>
        <h2 className="text-lg font-semibold">{due > 0 ? `${stop.place?.contactName} pays` : 'Nothing to pay'}</h2>
        <p className="text-5xl font-bold">{due > 0 ? formatBdt(due) : 'Paid'}</p>
        {due > 0 && door.paid > 0 ? <p className="mt-1 text-lg">{formatBdt(door.paid)} are paid already.</p> : null}
        <p className="mt-1 text-lg">
          {pieces(door.pieces)}, {door.orderNumber}
        </p>
      </div>

      {due > 0 ? (
        <fieldset className="min-w-0 space-y-3">
          <legend className="font-bold">How?</legend>
          <div className="flex flex-wrap gap-2">
            <BigChoice label="Cash" active={how === 'cash'} onClick={() => change({ how: 'cash' })} />
            <BigChoice label="bKash" active={how === 'bkash'} onClick={() => change({ how: 'bkash' })} />
            <BigChoice label="Cash and bKash" active={how === 'both'} onClick={() => change({ how: 'both' })} />
            {door.payLater ? <BigChoice label="Pays later" active={how === 'later'} onClick={() => change({ how: 'later' })} /> : null}
          </div>
          {how === 'both' || how === 'later' ? (
            <Field label={how === 'both' ? 'In cash' : 'In cash now, or nothing'}>
              <input className={`${inputStyle} text-2xl font-bold`} inputMode="numeric" value={draft.cash} onChange={(event) => change({ cash: latinDigits(event.target.value).replace(/\D/g, '') })} />
            </Field>
          ) : null}
          {how === 'both' && typed > 0 && typed < due ? <p className="text-xl font-bold">{formatBdt(due - typed)} with bKash</p> : null}
          {how === 'bkash' || how === 'both' ? (
            <>
              {shopNumber ? <p className="text-lg">The shop’s bKash number: {localPhone(shopNumber)}</p> : null}
              <Field label="Transaction number of bKash">
                <input
                  className={`${inputStyle} text-2xl font-bold uppercase`}
                  autoComplete="off"
                  autoCapitalize="characters"
                  maxLength={20}
                  value={transactionId}
                  onChange={(event) => change({ transactionId: latinDigits(event.target.value).replace(/\s/g, '').toUpperCase() })}
                />
              </Field>
            </>
          ) : null}
        </fieldset>
      ) : null}

      <PersonChoice question="Who takes the parcel?" people={people} name={draft.receivedBy} onName={(receivedBy) => change({ receivedBy })} />

      <button type="button" className={bigMain} disabled={!isRight || !draft.receivedBy.trim()} onClick={() => (change({ isAsking: true }), window.scrollTo({ top: 0 }))}>
        Continue
      </button>
      <button type="button" className={bigPlain} onClick={onBack}>
        Back
      </button>
      {due > 0 && !door.payLater ? (
        <button type="button" className="focus-ring tap-target w-full rounded font-semibold text-ironman-red" onClick={() => setNotPaid(true)}>
          The customer cannot pay all of it
        </button>
      ) : null}
    </section>
  )
}

const box = 'mx-auto max-w-xl space-y-5 rounded-lg bg-white p-4 text-ironman-navy shadow-soft'
