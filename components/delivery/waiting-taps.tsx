'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Phone } from 'lucide-react'
import { Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { endpoints } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { clockText } from '@/lib/days'
import { loadWithCopy } from '@/lib/saved-copy'
import { forgetRefused, readTaps, sendAgain, sendWaiting, useTapList, waitingOf } from '@/lib/tap-list'
import { needsOtherBagNumber, type SavedTap, type TapAction } from '@/lib/taps'
import { toast } from '@/lib/toast'
import { useAction } from '@/lib/use-action'
import { formatBdt, latinDigits } from '@/lib/utils'
import type { ShopNumbersResponse } from '@/types'

const words: Record<TapAction, string> = {
  'one-step-back': 'One step taken back',
  'on-my-way': 'On my way',
  arrived: 'I am here',
  count: 'Clothes collected',
  handover: 'Parcel handed over',
  'nobody-home': 'Nobody is home',
  'not-paid': 'Not paid, parcel back'
}

/** What he does with the things in his hands. */
const nowDo: Partial<Record<TapAction, string>> = {
  count: 'Keep the clothes with this bag number and bring them to the shop.',
  handover: 'If you took cash, it is written on your name. Bring it to the shop as always.',
  'not-paid': 'Bring the parcel back to the shop.'
}

/** Everything that the shop does not know yet, and what did not fit when it came there. */
export function WaitingTaps() {
  const userId = useAuthStore((state) => state.user?.id)
  const { taps, isRead } = useTapList()
  const [shopPhone, setShopPhone] = useState<string | null>(null)
  const { busy, run } = useAction()
  const waiting = waitingOf(taps, userId)
  const refused = taps.filter((tap) => tap.userId === userId && tap.state === 'refused')

  useEffect(() => {
    void readTaps()
    loadWithCopy<ShopNumbersResponse>(endpoints.shopNumbers).then(
      (numbers) => setShopPhone(numbers.shopPhone),
      () => {}
    )
  }, [])

  function sendNow() {
    void run(async () => {
      if (!userId) return
      await sendWaiting(userId)
      if (waitingOf(useTapList.getState().taps, userId).length) throw new Error('There is still no internet. Everything stays on this phone.')
    })
  }

  if (!isRead) return null
  return (
    <div className="max-w-xl space-y-5">
      {refused.length ? (
        <section className="note-bad p-5" aria-label="Did not fit">
          <h2 className="text-xl font-bold text-bad">Did not fit any more</h2>
          <ul className="divide-y divide-bad/30">
            {refused.map((tap) => (
              <li key={tap.id} className="space-y-2 py-4">
                <Tap tap={tap} />
                <p className="font-bold">{tap.reason}</p>
                {needsOtherBagNumber(tap) ? <OtherBagNumber tap={tap} /> : nowDo[tap.action] ? <p>{nowDo[tap.action]}</p> : null}
                <p>{tap.isKept ? 'The office has it on its list and calls you.' : 'The office does not know it. Please call the shop now.'}</p>
                <button type="button" className={plainButton} onClick={() => void forgetRefused(tap.id)}>
                  {tap.isKept ? 'I have read it' : 'I have told the shop'}
                </button>
              </li>
            ))}
          </ul>
          {shopPhone ? (
            <a href={`tel:${shopPhone}`} className={`${mainButton} w-full`}>
              <Phone className="h-5 w-5" aria-hidden />
              Call the shop
            </a>
          ) : null}
        </section>
      ) : null}

      {/* What did not fit is not "sent" for him */}
      {refused.length && !waiting.length ? null : (
        <section className="card space-y-3 p-5" aria-label="Waiting">
          <h2 className="heading">{waiting.length ? `${waiting.length} ${waiting.length === 1 ? 'step waits' : 'steps wait'} on this phone` : 'Everything is sent'}</h2>
          {waiting.length ? (
            <>
              <p>You can go on with your visits. The steps stay on this phone, also when it is switched off. They are sent by themselves as soon as there is internet and this app is open.</p>
              <ul className="lines">
                {waiting.map((tap) => (
                  <li key={tap.id} className="py-3">
                    <Tap tap={tap} />
                  </li>
                ))}
              </ul>
              <button type="button" className={`${mainButton} w-full`} disabled={busy} onClick={sendNow}>
                {busy ? 'Sending…' : 'Send now'}
              </button>
            </>
          ) : null}
        </section>
      )}
    </div>
  )
}

/** Everything that he counted is still there. Only the number on the bag was taken. */
function OtherBagNumber({ tap }: { tap: SavedTap }) {
  const [number, setNumber] = useState('')
  const { busy, run } = useAction()

  function send(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const state = await sendAgain(tap, { bagNumber: number })
      if (state === 'sent') toast.success(`Collected: bag ${number}`)
      else if (state === 'waiting') toast.warning('Saved on this phone. It is sent as soon as there is internet.', { id: 'saved-on-phone' })
    })
  }

  return (
    <form onSubmit={send} className="space-y-3">
      <p>Write another number on the bag and type it here. You do not have to count again.</p>
      <Field label="New number on the bag">
        <input
          className={`${inputStyle} text-2xl font-bold`}
          value={number}
          required
          pattern="[A-Za-z0-9\-]{1,12}"
          title="A bag number has only English letters and digits."
          inputMode="numeric"
          autoComplete="off"
          onChange={(event) => setNumber(latinDigits(event.target.value).trim().toUpperCase())}
        />
      </Field>
      <button type="submit" className={`${mainButton} w-full`} disabled={busy || !number}>
        {busy ? 'Sending…' : 'Send again'}
      </button>
    </form>
  )
}

function Tap({ tap }: { tap: SavedTap }) {
  const cash = Number(tap.body.cash ?? 0)
  return (
    <p>
      <span className="flex justify-between gap-3 heading">
        <span>{words[tap.action]}</span>
        <span>{clockText(tap.doneAt)}</span>
      </span>
      {tap.label}
      {tap.action === 'count' ? `, bag ${String(tap.body.bagNumber)}` : ''}
      {cash > 0 ? <strong className="block">{formatBdt(cash)} in cash</strong> : null}
    </p>
  )
}
