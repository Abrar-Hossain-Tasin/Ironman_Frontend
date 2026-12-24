'use client'

import { useEffect, useState } from 'react'
import { Phone } from 'lucide-react'
import { mainButton, plainButton } from '@/components/ui/form'
import { endpoints } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { clockText } from '@/lib/days'
import { loadWithCopy } from '@/lib/saved-copy'
import { forgetRefused, readTaps, sendWaiting, useTapList, waitingOf } from '@/lib/tap-list'
import type { SavedTap, TapAction } from '@/lib/taps'
import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
import type { ShopNumbersResponse } from '@/types'

const words: Record<TapAction, string> = {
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
    loadWithCopy<ShopNumbersResponse>(endpoints.shopNumbers).then((numbers) => setShopPhone(numbers.shopPhone), () => {})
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
    <div className="mx-auto max-w-xl space-y-5">
      {refused.length ? (
        <section className="space-y-3 rounded-lg border-2 border-ironman-red bg-white p-4" aria-label="Did not fit">
          <h2 className="text-lg font-bold text-ironman-red">Did not fit any more</h2>
          <ul className="space-y-3">
            {refused.map((tap) => (
              <li key={tap.id} className="space-y-2 rounded-lg border border-ironman-navy-100 p-3">
                <Tap tap={tap} />
                <p className="font-semibold text-ironman-navy">{tap.reason}</p>
                {nowDo[tap.action] ? <p className="text-gray-700">{nowDo[tap.action]}</p> : null}
                <p className="text-gray-700">{tap.isKept ? 'The office has it on its list and calls you.' : 'The office does not know it. Please call the shop now.'}</p>
                <button type="button" className={plainButton} onClick={() => void forgetRefused(tap.id)}>
                  {tap.isKept ? 'I have read it' : 'I have told the shop'}
                </button>
              </li>
            ))}
          </ul>
          {shopPhone ? (
            <a href={`tel:${shopPhone}`} className={`${mainButton} inline-flex w-full items-center justify-center gap-2`}>
              <Phone className="h-4 w-4" aria-hidden />
              Call the shop
            </a>
          ) : null}
        </section>
      ) : null}

      <section className="space-y-3 rounded-lg bg-white p-4 shadow-soft" aria-label="Waiting">
        <h2 className="text-lg font-bold text-ironman-navy">{waiting.length ? `${waiting.length} ${waiting.length === 1 ? 'step waits' : 'steps wait'} on this phone` : 'Everything is sent'}</h2>
        {waiting.length ? (
          <>
            <p className="text-gray-700">You can go on with your visits. The steps stay on this phone, also when it is switched off. They are sent by themselves as soon as there is internet and this app is open.</p>
            <ul className="space-y-3">
              {waiting.map((tap) => (
                <li key={tap.id} className="rounded-lg border border-ironman-navy-100 p-3">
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
    </div>
  )
}

function Tap({ tap }: { tap: SavedTap }) {
  const cash = Number(tap.body.cash ?? 0)
  return (
    <p className="text-gray-700">
      <span className="flex justify-between gap-3 text-lg font-bold text-ironman-navy">
        <span>{words[tap.action]}</span>
        <span>{clockText(tap.doneAt)}</span>
      </span>
      {tap.label}
      {tap.action === 'count' ? `, bag ${String(tap.body.bagNumber)}` : ''}
      {cash > 0 ? <strong className="block text-ironman-navy">{formatBdt(cash)} in cash</strong> : null}
    </p>
  )
}
