'use client'

import { useEffect, useState } from 'react'
import { Phone } from 'lucide-react'
import { BigChoice, peopleAt, PersonChoice } from '@/components/delivery/person-choice'
import { TrxField } from '@/components/money/trx-field'
import { bigMain, bigPlain, Field, inputStyle, ReasonField } from '@/components/ui/form'
import { apiFetch, endpoints } from '@/lib/api'
import { useDoorAction, useSaved } from '@/lib/door'
import { bkashKinds, bkashNumber, pieces } from '@/lib/orders'
import { loadWithCopy } from '@/lib/saved-copy'
import { useTapList } from '@/lib/tap-list'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt, latinDigits, localPhone } from '@/lib/utils'
import type { DoorStop, ShopNumbersResponse } from '@/types'

type How = 'cash' | 'bkash' | 'both' | 'later'
type Draft = {
  how: How | null
  cash: string
  /** What the customer puts into his hand, to count the change with. It never leaves this phone. */
  given?: string
  transactionId: string
  receivedBy: string
  isAsking: boolean
  isAsked?: boolean
}

type DoorHandoverProps = {
  door: DoorStop
  isOffline: boolean
  onReload: () => void
  onDone: () => void
  onBack: () => void
}

/** First the money and the name, then one more question. One wrong touch delivers nothing. */
export function DoorHandover({ door, isOffline, onReload, onDone, onBack }: DoorHandoverProps) {
  const { stop, due } = door
  const people = peopleAt(stop)
  const [draft, save] = useSaved<Draft>(`ironman-handover-${stop.id}`, {
    how: null,
    cash: '',
    transactionId: '',
    receivedBy: people[0] ?? '',
    isAsking: false
  })
  const [numbers, setNumbers] = useState<ShopNumbersResponse | null>(null)
  const [isNotPaid, setNotPaid] = useState(false)
  const [isKeeping, setKeeping] = useState(false)
  /** The number that the shop did not take, and why. It stands at the field until he types another one */
  const [notTaken, setNotTaken] = useState<{ number: string; why: string } | null>(null)
  /** On this phone he has written it down at another door already. That is known without internet too */
  const usedHere = useTapList((state) => state.taps.some((tap) => tap.action === 'handover' && tap.state !== 'refused' && tap.stopId !== stop.id && tap.body.transactionId === draft.transactionId))
  const { busy, send } = useDoorAction(door, () => {
    save(null)
    onDone()
  })

  useEffect(() => {
    loadWithCopy<ShopNumbersResponse>(endpoints.shopNumbers).then(setNumbers, () => {})
  }, [])

  // He waits at the door for the owner's answer
  const question = door.payLaterAsked ?? null
  const isAsked = question ? question.answer === null : Boolean(draft.isAsked)
  useRefresh(onReload, 10, isAsked && !door.payLater)

  const change = (part: Partial<Draft>) => save({ ...draft, ...part })
  const { how, transactionId } = draft
  const typed = Number(draft.cash || 0)
  const cash = how === 'cash' ? due : how === 'both' || how === 'later' ? typed : 0
  const bkash = how === 'bkash' ? due : how === 'both' ? due - typed : 0
  const rest = due === 0 ? 0 : due - cash - bkash
  const short = draft.given && cash > 0 ? Math.max(0, cash - Number(draft.given)) : 0
  /** What he has to give back. It stands on the last question too, because there he has the money in his hand */
  const changeBack = draft.given && cash > 0 ? Math.max(0, Number(draft.given) - cash) : 0
  const wrongNumber = bkash === 0 || !transactionId ? undefined : notTaken?.number === transactionId ? notTaken.why : usedHere ? 'You have written down this number at another door already. Please look at the message of bKash again.' : undefined
  const isRight = short === 0 && isPaid() && !wrongNumber

  function isPaid() {
    return due === 0 || (how === 'cash' ? true : how === 'bkash' ? bkashNumber.test(transactionId) : how === 'both' ? typed > 0 && typed < due && bkashNumber.test(transactionId) : how === 'later' && typed >= 0 && typed < due)
  }

  const todo =
    due > 0 && !how
      ? 'Choose how the customer pays.'
      : (how === 'both' || how === 'later') && typed >= due && due > 0
        ? `The cash has to be less than ${formatBdt(due)}. For all of it, choose “Cash”.`
        : how === 'both' && typed === 0
          ? 'Write down how much is in cash.'
          : short > 0
            ? how === 'later'
              ? `You have ${formatBdt(short)} less than you wrote down. Write down only what the customer gives you.`
              : `${formatBdt(short)} are missing. Take the rest, or tap “${door.payLater ? 'Pays later' : 'The customer cannot pay all of it'}”.`
          : wrongNumber
            ? 'This number was not taken. Write down another one, or take cash.'
          : !isRight
            ? 'Write down the transaction number of bKash. It has exactly 10 English letters and digits.'
            : !draft.receivedBy.trim()
              ? 'Write down who takes the parcel.'
              : null

  async function handOver() {
    const worked = await send(
      'handover',
      {
        due,
        cash,
        bkash,
        transactionId: bkash > 0 ? transactionId : null,
        receivedBy: draft.receivedBy.trim()
      },
      `Delivered: ${door.orderNumber}`,
      true,
      (why) => bkash > 0 && /TrxID|bKash/.test(why) && setNotTaken({ number: transactionId, why })
    )
    // Refused, for example because the bKash number was used before: back to the fields, where it can be changed
    if (!worked) save({ ...draft, isAsking: false })
  }

  if (isNotPaid) {
    return (
      <section key="not-paid" className={box} aria-label="Not paid">
        <h2 className="text-2xl font-bold">The customer cannot pay {formatBdt(due)}?</h2>
        {isKeeping ? (
          <>
            <p className="note-warn text-xl font-bold" role="alert">
              Really not paid? The customer gets a message at once.
            </p>
            <button type="button" className={bigMain} disabled={busy} onClick={() => void send('not-paid', {}, 'Saved. Please bring the parcel back to the shop.')}>
              Yes, the customer did not pay
            </button>
            <button type="button" className={bigPlain} disabled={busy} onClick={() => setKeeping(false)}>
              No, back
            </button>
          </>
        ) : (
          <>
            <p className="text-lg">No money, no parcel. Bring it back to the shop.</p>
            <AskOwner door={door} asked={isAsked} isOffline={isOffline} onAsked={() => (change({ isAsked: true }), onReload())} onLater={() => (change({ how: 'later' }), setNotPaid(false))} />
            {numbers?.shopPhone ? (
              <a href={`tel:${numbers.shopPhone}`} className={bigPlain}>
                <Phone className="h-5 w-5" aria-hidden />
                Call the shop
              </a>
            ) : null}
            <button type="button" className={bigMain} disabled={busy} onClick={() => setKeeping(true)}>
              Not paid, I keep the parcel
            </button>
            <button type="button" className={bigPlain} disabled={busy} onClick={() => setNotPaid(false)}>
              Back
            </button>
          </>
        )}
      </section>
    )
  }

  // Later the shop finds out that the number was used before, and the parcel is gone
  const cannotCheck =
    isOffline && bkash > 0 ? (
      <p className="note-bad text-lg font-bold" role="alert">
        No internet: nobody can check this bKash number now. Look at the message on the customer’s phone, its time and its amount. If you are not sure, take cash or wait for internet.
      </p>
    ) : null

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
          {changeBack > 0 ? <li className="font-bold">{`Change to give: ${formatBdt(changeBack)}`}</li> : null}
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
        {cannotCheck}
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
          {door.bagNumber ? <strong className="block">Bag {door.bagNumber}</strong> : null}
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
              <input
                className={`${inputStyle} text-2xl font-bold`}
                inputMode="numeric"
                value={draft.cash}
                onChange={(event) =>
                  change({
                    cash: latinDigits(event.target.value).replace(/\D/g, '')
                  })
                }
              />
            </Field>
          ) : null}
          {cash > 0 ? <Change due={cash} given={draft.given ?? ''} onGiven={(given) => change({ given })} /> : null}
          {how === 'both' && typed > 0 && typed < due ? <p className="text-xl font-bold">{formatBdt(due - typed)} with bKash</p> : null}
          {how === 'bkash' || how === 'both' ? (
            <>
              {numbers?.bkashNumber ? (
                <p className="text-lg">
                  The shop’s bKash number: {localPhone(numbers.bkashNumber)}
                  {numbers.bkashKind ? `, “${bkashKinds[numbers.bkashKind]}”` : ''}
                </p>
              ) : null}
              <TrxField big label="Transaction number of bKash" value={transactionId} wrong={wrongNumber} onChange={(next) => change({ transactionId: next })} />
              {cannotCheck}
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
        <button type="button" className={short > 0 ? bigPlain : 'btn-text w-full'} onClick={() => setNotPaid(true)}>
          The customer cannot pay all of it
        </button>
      ) : null}
    </section>
  )
}

/** For him to count with. Optional, but if it is too little he cannot go on. */
function Change({ due, given, onGiven }: { due: number; given: string; onGiven: (given: string) => void }) {
  const back = Number(given) - due
  return (
    <>
      <Field label="The customer gives (optional)">
        <input className={`${inputStyle} text-2xl font-bold`} inputMode="numeric" maxLength={6} value={given} onChange={(event) => onGiven(latinDigits(event.target.value).replace(/\D/g, ''))} />
      </Field>
      {given ? (
        <p className={`text-2xl font-bold ${back < 0 ? 'text-bad' : 'text-good'}`} role="status">
          {back < 0 ? `Still ${formatBdt(-back)} short` : back === 0 ? 'Exactly right' : `Change to give: ${formatBdt(back)}`}
        </p>
      ) : null}
    </>
  )
}

/** He waits at the door for the answer. When it is yes, "Pays later" stands in the choice of the money. */
function AskOwner({ door, asked, isOffline, onAsked, onLater }: { door: DoorStop; asked: boolean; isOffline: boolean; onAsked: () => void; onLater: () => void }) {
  const [question, setQuestion] = useState('')
  const { busy, run } = useAction()

  if (door.payLater) {
    return (
      <button type="button" className={bigMain} onClick={onLater}>
        The owner says yes: pays later
      </button>
    )
  }
  if (door.payLaterAsked?.answer === false) return <PayLaterNote door={door} />
  if (asked)
    return (
      <p className="note-warn text-lg font-bold">
        <span>The owner has your question. Please wait here for the answer.</span> <span>{`If none has come after ${door.waitMinutes ?? 10} minutes, call the shop.`}</span>
      </p>
    )
  if (isOffline) return <p className="note-warn text-lg font-bold">No internet: you cannot ask the owner here. Please call the shop.</p>
  return (
    <div className="space-y-4 border-t border-line pt-4">
      <ReasonField label="Or ask the owner: may they pay later?" value={question} onChange={setQuestion} often={['Pays tomorrow', 'Has only a part of it', 'Pays at the end of the month']} />
      <button
        type="button"
        className={bigPlain}
        disabled={busy || !question.trim()}
        onClick={() =>
          void run(async () => {
            await apiFetch(`/orders/${door.orderId}/pay-later-question`, {
              method: 'POST',
              body: { text: question.trim() }
            })
            onAsked()
          }, 'The owner has been asked')
        }
      >
        {busy ? 'Sending…' : 'Ask the owner'}
      </button>
    </div>
  )
}

/** The question to the owner and what became of it, so nobody asks twice. */
export function PayLaterNote({ door: { payLater, payLaterAsked: asked } }: { door: DoorStop }) {
  if (payLater) return <p className="note-warn font-bold">The owner allows this customer to pay later.</p>
  if (!asked) return null
  return asked.answer === null ? <p className="note-warn font-bold">{`${asked.by} has asked the owner whether the customer may pay later. There is no answer yet.`}</p> : <p className="note-bad font-bold">The owner says no: the customer cannot pay later.</p>
}

const box = 'card max-w-xl space-y-5 p-5'
