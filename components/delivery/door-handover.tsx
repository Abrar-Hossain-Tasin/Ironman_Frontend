'use client'

import { useEffect, useState } from 'react'
import { BigChoice, peopleAt, PersonChoice } from '@/components/delivery/person-choice'
import { bigMain, bigPlain, Field, inputStyle, ReasonField } from '@/components/ui/form'
import { apiFetch, endpoints } from '@/lib/api'
import { useDoorAction, useSaved } from '@/lib/door'
import { bkashKinds, bkashNumber, pieces } from '@/lib/orders'
import { loadWithCopy } from '@/lib/saved-copy'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt, latinDigits, localPhone } from '@/lib/utils'
import type { DoorStop, ShopNumbersResponse } from '@/types'

type How = 'cash' | 'bkash' | 'both' | 'later'
type Draft = { how: How | null; cash: string; transactionId: string; receivedBy: string; isAsking: boolean; isAsked?: boolean }

type DoorHandoverProps = { door: DoorStop; onReload: () => void; onDone: () => void; onBack: () => void }

/** First the money and the name, then one more question. One wrong touch delivers nothing. */
export function DoorHandover({ door, onReload, onDone, onBack }: DoorHandoverProps) {
  const { stop, due } = door
  const people = peopleAt(stop)
  const [draft, save] = useSaved<Draft>(`ironman-handover-${stop.id}`, { how: null, cash: '', transactionId: '', receivedBy: people[0] ?? '', isAsking: false })
  const [numbers, setNumbers] = useState<ShopNumbersResponse | null>(null)
  const [isNotPaid, setNotPaid] = useState(false)
  const { busy, send } = useDoorAction(door, () => {
    save(null)
    onDone()
  })

  useEffect(() => {
    loadWithCopy<ShopNumbersResponse>(endpoints.shopNumbers).then(setNumbers, () => {})
  }, [])

  // He waits at the door for the owner's answer
  useRefresh(onReload, 10, Boolean(draft.isAsked) && !door.payLater)

  const change = (part: Partial<Draft>) => save({ ...draft, ...part })
  const { how, transactionId } = draft
  const typed = Number(draft.cash || 0)
  const cash = how === 'cash' ? due : how === 'both' || how === 'later' ? typed : 0
  const bkash = how === 'bkash' ? due : how === 'both' ? due - typed : 0
  const rest = due === 0 ? 0 : due - cash - bkash
  const isRight =
    due === 0 ||
    (how === 'cash' ? true : how === 'bkash' ? bkashNumber.test(transactionId) : how === 'both' ? typed > 0 && typed < due && bkashNumber.test(transactionId) : how === 'later' && typed >= 0 && typed < due)

  const todo =
    due > 0 && !how
      ? 'Choose how the customer pays.'
      : (how === 'both' || how === 'later') && typed >= due && due > 0
        ? `The cash has to be less than ${formatBdt(due)}. For all of it, choose “Cash”.`
        : how === 'both' && typed === 0
          ? 'Write down how much is in cash.'
          : !isRight
            ? 'Write down the transaction number of bKash. It has 6 to 20 letters and digits.'
            : !draft.receivedBy.trim()
              ? 'Write down who takes the parcel.'
              : null

  async function handOver() {
    await send(
      'handover',
      { due, cash, bkash, transactionId: bkash > 0 ? transactionId : null, receivedBy: draft.receivedBy.trim() },
      `Delivered: ${door.orderNumber}`,
      true
    )
  }

  if (isNotPaid) {
    return (
      <section key="not-paid" className={box} aria-label="Not paid">
        <h2 className="text-2xl font-bold">The customer cannot pay {formatBdt(due)}?</h2>
        <p className="text-lg">Then keep the parcel and bring it back to the shop. The office, the owner and the customer get a message, and the customer chooses a new time.</p>
        <AskOwner door={door} asked={draft.isAsked ?? false} onAsked={() => change({ isAsked: true })} onLater={() => (change({ how: 'later' }), setNotPaid(false))} />
        <button type="button" className={bigMain} disabled={busy} onClick={() => void send('not-paid', {}, 'Saved. Please bring the parcel back to the shop.')}>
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
      <section key="right" className={box} aria-label="Is everything right?">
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
          {due === 0 ? <li>Already paid in full</li> : null}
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
    <section key="pay" className={box} aria-label="Hand over the parcel">
      <div>
        <h2 className="text-lg">{due > 0 ? `${stop.place?.contactName} pays` : 'Nothing to pay'}</h2>
        <p className="text-5xl font-bold">{due > 0 ? formatBdt(due) : 'Paid'}</p>
        {due > 0 && door.paid > 0 ? <p className="mt-1 text-lg">{formatBdt(door.paid)} has already been paid.</p> : null}
        <p className="mt-1 text-lg">
          {pieces(door.pieces)}, {door.orderNumber}
        </p>
      </div>

      {due > 0 ? (
        <fieldset className="min-w-0 space-y-3">
          <legend className="font-bold">How?</legend>
          <div className="flex flex-wrap gap-3">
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
              {numbers?.bkashNumber ? (
                <p className="text-lg">
                  The shop’s bKash number: {localPhone(numbers.bkashNumber)}
                  {numbers.bkashKind ? `, “${bkashKinds[numbers.bkashKind]}”` : ''}
                </p>
              ) : null}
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

      {todo ? <p className="font-bold text-warn">{todo}</p> : null}
      <button type="button" className={bigMain} disabled={todo !== null} onClick={() => (change({ isAsking: true }), window.scrollTo({ top: 0 }))}>
        Continue
      </button>
      <button type="button" className={bigPlain} onClick={onBack}>
        Back
      </button>
      {due > 0 && !door.payLater ? (
        <button type="button" className="btn-text w-full" onClick={() => setNotPaid(true)}>
          The customer cannot pay all of it
        </button>
      ) : null}
    </section>
  )
}

/** He waits at the door for the answer. When it is yes, "Pays later" stands in the choice of the money. */
function AskOwner({ door, asked, onAsked, onLater }: { door: DoorStop; asked: boolean; onAsked: () => void; onLater: () => void }) {
  const [question, setQuestion] = useState('')
  const { busy, run } = useAction()

  if (door.payLater) {
    return (
      <button type="button" className={bigMain} onClick={onLater}>
        The owner says yes: pays later
      </button>
    )
  }
  if (asked) return <p className="note-warn text-lg font-bold">The owner has your question. Please wait here. You get a message, and after a yes a button for “Pays later” stands here.</p>
  return (
    <div className="space-y-4 border-t border-line pt-4">
      <ReasonField label="Or ask the owner: may they pay later?" value={question} onChange={setQuestion} often={['Pays tomorrow', 'Has only a part of it', 'Pays at the end of the month']} />
      <button
        type="button"
        className={bigPlain}
        disabled={busy || !question.trim()}
        onClick={() =>
          void run(async () => {
            await apiFetch(`/orders/${door.orderId}/pay-later-question`, { method: 'POST', body: { text: question.trim() } })
            onAsked()
          }, 'The owner has been asked')
        }
      >
        {busy ? 'Sending…' : 'Ask the owner'}
      </button>
    </div>
  )
}

const box = 'card max-w-xl space-y-5 p-5'
