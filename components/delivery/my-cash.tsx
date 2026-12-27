'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { EnvelopeCard } from '@/components/money/envelope-card'
import { Choice } from '@/components/ui/choice'
import { AmountInput, amountProblem } from '@/components/ui/amount-input'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { Sure } from '@/components/ui/sure'
import { apiFetch, hadNoAnswer } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { clockText, dayOf, dayText, momentText, today } from '@/lib/days'
import { differenceText } from '@/lib/money'
import { saveCash, savedCash } from '@/lib/my-day'
import { useTapList, waitingOf } from '@/lib/tap-list'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt } from '@/lib/utils'
import type { EnvelopeResponse, MyCashResponse } from '@/types/money'

/** What should be in the pocket now, order by order, and the envelope at the end of the shift. */
export function MyCash() {
  const userId = useAuthStore((state) => state.user?.id)
  const taps = useTapList((state) => state.taps)
  const waiting = waitingOf(taps, userId)
  const [mine, setMine] = useState<MyCashResponse | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [closing, setClosing] = useState(false)
  const [saying, setSaying] = useState<EnvelopeResponse | null>(null)

  const load = useCallback(async () => {
    if (!userId) return
    try {
      const next = await apiFetch<MyCashResponse>('/delivery/cash')
      setMine(next)
      setSavedAt(null)
      setError(null)
      await saveCash(userId, next)
    } catch (err) {
      const copy = hadNoAnswer(err) ? await savedCash(userId) : null
      if (copy) {
        setMine((now) => now ?? copy.value)
        setSavedAt(copy.savedAt)
      }
      setError(err instanceof Error ? err.message : 'Your cash could not be loaded.')
    }
  }, [userId])
  // What waits on this phone changes the list as soon as it is sent
  useEffect(() => {
    void load()
  }, [load, waiting.length])
  useRefresh(load, 30, !closing && !saying)

  const onThePhone = waiting.reduce((sum, tap) => sum + (tap.action === 'handover' ? Number(tap.body.cash ?? 0) : 0), 0)
  const waits = waiting.length ? (
    <p className="note-warn font-bold">
      {waiting.length} {waiting.length === 1 ? 'step waits' : 'steps wait'} on this phone{onThePhone ? `, with ${formatBdt(onThePhone)} in cash` : ''}. {onThePhone && mine ? `The ${formatBdt(onThePhone)} are in the sum above already, and they go into the envelope too.` : ''}
    </p>
  ) : null

  if (!mine) {
    return error ? (
      <div className="max-w-xl space-y-4">
        {waits}
        <LoadError text={error} onRetry={load} />
      </div>
    ) : (
      <DetailSkeleton />
    )
  }

  // Below 0 after an envelope with too much in it. Nobody has less than nothing in the pocket, the line below says why
  const pocket = Math.max(0, mine.expected + onThePhone)
  return (
    <div className="max-w-xl space-y-5">
      <section className="card p-5" aria-label="In your pocket">
        <p className="font-bold">{mine.before > 0 ? 'On your name now' : 'Should be in your pocket now'}</p>
        <p className="text-4xl font-bold">{formatBdt(pocket)}</p>
        <ul className="mt-3 space-y-1">
          {mine.given.map((one) => (
            <Line key={one.id} text={`Change from ${one.madeBy}, ${dayOf(one.at) === today() ? clockText(one.at) : momentText(one.at)}`} amount={one.amount} />
          ))}
          {mine.before !== 0 ? <Line text={mine.before > 0 ? 'Not yet found in your envelope' : 'Too much in an earlier envelope'} amount={Math.abs(mine.before)} /> : null}
          {onThePhone ? <Line text="On this phone, not sent yet" amount={onThePhone} /> : null}
        </ul>
        {mine.before > 0 ? <p className="mt-2 text-sm text-muted">What is still open: count it together with the accounts admin. Nobody takes it from your pay.</p> : null}
        {mine.expected > 0 ? (
          <button type="button" className={`${mainButton} mt-5 min-h-14 w-full text-lg`} onClick={() => setClosing(true)}>
            Close the envelope
          </button>
        ) : null}
      </section>
      {waits}
      {error ? <p className="note-warn font-bold">No internet. These amounts are from {savedAt ? momentText(savedAt) : 'before'}. At the end of the shift: write the amount on the envelope and put it into the box. Close it here as soon as you have internet again.</p> : null}

      <section aria-label="Order by order">
        <h2 className="heading mb-3">Taken at the door</h2>
        {mine.lines.length === 0 ? <p className="card p-5">No cash since your last envelope.</p> : null}
        <ul className="card lines px-5">
          {mine.lines.map((line) => (
            <li key={line.orderId + line.at} className="flex items-center justify-between gap-3 py-3">
              <span>
                <strong className="text-lg">{line.orderNumber.slice(-4)}</strong>, {line.paidBy}, {dayOf(line.at) === today() ? clockText(line.at) : momentText(line.at)}
                {line.toCheck ? <span className="block text-sm text-warn">The office asks you about this one.</span> : null}
              </span>
              <strong className="whitespace-nowrap">{formatBdt(line.amount)}</strong>
            </li>
          ))}
        </ul>
        {mine.removed?.length ? (
          <ul className="card lines mt-3 px-5" aria-label="Taken off by the office">
            {mine.removed.map((line) => (
              <li key={line.orderId + line.at} className="flex items-center justify-between gap-3 py-3">
                <span className="min-w-0">
                  <span>{`${line.orderNumber}: taken off by the office`}</span>
                  <span className="block text-sm text-muted typed">“{line.reason}”</span>
                </span>
                <s className="whitespace-nowrap text-muted">{formatBdt(line.amount)}</s>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {mine.envelopes.length ? (
        <section aria-label="My envelopes">
          <h2 className="heading mb-3">My envelopes</h2>
          <ul className="space-y-3">
            {mine.envelopes.map((envelope) => (
              <EnvelopeCard key={envelope.id} envelope={envelope} title={dayText(envelope.day)}>
                {envelope.red ? <p className="mt-2 font-bold">Please count it together with {envelope.countedBy} at the start of your next shift.</p> : null}
                {envelope.difference && !envelope.answer ? (
                  <button type="button" className={`${plainButton} mt-2`} aria-label={`Say something about the envelope of ${dayText(envelope.day)}`} onClick={() => setSaying(envelope)}>
                    What do you say about it?
                  </button>
                ) : null}
              </EnvelopeCard>
            ))}
          </ul>
        </section>
      ) : null}
      {closing ? <CloseEnvelope mine={mine} pocket={pocket} waiting={waiting.length} onRefused={load} onClose={() => (setClosing(false), void load())} /> : null}
      {saying ? <OwnWords envelope={saying} onClose={() => (setSaying(null), void load())} /> : null}
    </div>
  )
}

function Line({ text, amount }: { text: string; amount: number }) {
  return (
    <li className="flex justify-between gap-3">
      <span>{text}</span>
      <strong className="whitespace-nowrap">{formatBdt(amount)}</strong>
    </li>
  )
}

/** The words of the delivery man stand beside the count, and the owner reads them before deciding. */
function OwnWords({ envelope, onClose }: { envelope: EnvelopeResponse; onClose: () => void }) {
  const [words, setWords] = useState('')
  const { busy, run } = useAction()

  async function send(event: FormEvent) {
    event.preventDefault()
    if (
      await run(
        () =>
          apiFetch(`/delivery/cash/envelopes/${envelope.id}/answer`, {
            method: 'PUT',
            body: { reason: words.trim() }
          }),
        'It stands beside the count now'
      )
    )
      onClose()
  }

  return (
    <Dialog title={`${dayText(envelope.day)}: ${differenceText(envelope)}`} save={busy ? 'Sending…' : 'Send'} busy={busy || !words.trim()} onSubmit={(event) => void send(event)} onClose={onClose}>
      <p>
        You wrote {formatBdt(envelope.amount)} on it, {envelope.countedBy} counted {formatBdt(envelope.counted ?? 0)}. The accounts admin and the owner read your words. You can say it once.
      </p>
      <ReasonField label="Your words" value={words} onChange={setWords} often={[`I put ${formatBdt(envelope.amount)} into it`, 'I do not know why', 'I have found it, I bring it']} />
    </Dialog>
  )
}

/** The amount is typed, not taken over, so that everybody really counts. */
function CloseEnvelope({ mine, pocket, waiting, onRefused, onClose }: { mine: MyCashResponse; pocket: number; waiting: number; onRefused: () => Promise<void>; onClose: () => void }) {
  const [amount, setAmount] = useState('')
  const [handedTo, setHandedTo] = useState<'box' | 'accounts'>('box')
  const [note, setNote] = useState('')
  const { busy, run } = useAction()
  const difference = amount === '' || amountProblem(amount, {}) ? 0 : Math.round((Number(amount) - pocket) * 100) / 100

  async function save(event: FormEvent) {
    event.preventDefault()
    const worked = await run(
      () =>
        apiFetch('/delivery/cash/envelopes', {
          method: 'POST',
          body: {
            expected: mine.expected,
            amount: Number(amount),
            handedTo,
            note: note.trim() || null,
            waiting
          }
        }),
      'The envelope is closed'
    )
    // Refused: the list can have changed meanwhile, so the page shows the new one and the typed amount stays
    await (worked ? onClose() : onRefused())
  }

  return (
    <Dialog title="Close the envelope" save={busy ? 'Saving…' : 'It is closed'} busy={busy} onSubmit={(event) => void save(event)} onClose={onClose}>
      <p>
        {mine.given.length ? 'Put everything into it, also the change:' : 'Put everything into it:'} <strong>{formatBdt(pocket)}</strong>. Write your name, the date and the amount on it.
      </p>
      <Field label="Count it. How much is in it?">
        <AmountInput min={0.01} autoFocus className={`${inputStyle} text-xl font-bold`} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      {difference !== 0 ? (
        <p className="note-warn font-bold" role="status">
          That is {formatBdt(Math.abs(difference))} {difference < 0 ? 'less' : 'more'}. Please count once more. If it stays like that, close it anyway and write what you know.
        </p>
      ) : null}
      {/* A closed envelope cannot be changed any more, and one digit too many makes a big sum */}
      {Math.abs(difference) >= 100 ? <Sure key={amount}>{`Yes, I have counted twice: ${formatBdt(Number(amount))} are in it.`}</Sure> : null}
      <Choice
        label="Where does it go?"
        options={[
          ['box', 'Into the box with the slot'],
          ['accounts', 'To the accounts admin']
        ]}
        chosen={[handedTo]}
        onChoose={setHandedTo}
      />
      <Field label={difference !== 0 ? 'What do you know about it?' : 'Note (optional)'}>
        <input className={inputStyle} maxLength={200} value={note} onChange={(event) => setNote(event.target.value)} />
      </Field>
      {waiting ? (
        <p className="text-sm text-muted">
          {waiting} {waiting === 1 ? 'step still waits' : 'steps still wait'} on this phone. The office sees that, and the cash of it joins this envelope later by itself.
        </p>
      ) : null}
    </Dialog>
  )
}
