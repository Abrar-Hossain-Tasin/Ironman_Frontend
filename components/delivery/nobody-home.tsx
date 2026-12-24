'use client'

import { useEffect, useState } from 'react'
import { Check, Phone } from 'lucide-react'
import { bigMain, bigPlain } from '@/components/delivery/door-card'
import { clockText } from '@/lib/days'
import { useDoorAction, useSaved, whereAmI } from '@/lib/door'
import { localPhone } from '@/lib/utils'
import type { DoorStop } from '@/types'

const WAIT_MINUTES = 5

type NobodyHomeProps = { door: DoorStop; onDone: (door: DoorStop) => void; onBack: () => void }

/** Two calls and five minutes. After that the visit is over, and the customer chooses a new time. */
export function NobodyHome({ door, onDone, onBack }: NobodyHomeProps) {
  const { stop } = door
  const [calls, saveCalls] = useSaved<string[]>(`ironman-calls-${stop.id}`, [])
  const [now, setNow] = useState(() => Date.now())
  const { busy, send } = useDoorAction((next) => {
    saveCalls(null)
    onDone(next)
  })

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const waitUntil = new Date(stop.arrivedAt ?? now).getTime() + WAIT_MINUTES * 60000
  const secondsLeft = Math.ceil((waitUntil - now) / 1000)
  const ready = calls.length >= 2 && secondsLeft <= 0

  async function finish() {
    await send(
      `/delivery/stops/${stop.id}/nobody-home`,
      { firstCallAt: calls[0], secondCallAt: calls[1], ...(await whereAmI()) },
      'Saved. The customer chooses a new time.'
    )
  }

  return (
    <section className="mx-auto max-w-xl space-y-4 rounded-lg bg-white p-4 text-ironman-navy shadow-soft" aria-label="Nobody opens">
      <h2 className="text-2xl font-bold">Nobody opens</h2>
      <p className="text-lg">{stop.place?.contactName}: call twice and wait five minutes.</p>

      <a href={`tel:${stop.place?.contactPhone}`} className={calls.length < 2 ? bigMain : bigPlain} onClick={() => saveCalls(calls.length < 2 ? [...calls, new Date().toISOString()] : calls)}>
        <Phone className="h-5 w-5" aria-hidden />
        {calls.length === 0 ? 'Call' : calls.length === 1 ? 'Call again' : 'Call once more'} {localPhone(stop.place?.contactPhone)}
      </a>

      <ul className="space-y-2 text-lg">
        <Point done={calls.length > 0} text={calls[0] ? `Called at ${clockText(calls[0])}` : 'First call'} />
        <Point done={calls.length > 1} text={calls[1] ? `Called at ${clockText(calls[1])}` : 'Second call'} />
        <Point
          done={secondsLeft <= 0}
          text={secondsLeft <= 0 ? 'You have waited five minutes' : `Wait ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')} more`}
        />
      </ul>

      <button type="button" className={bigMain} disabled={busy || !ready} onClick={() => void finish()}>
        {busy ? 'Saving…' : 'Nobody is home'}
      </button>
      <button type="button" className={bigPlain} disabled={busy} onClick={onBack}>
        Back, somebody came
      </button>
    </section>
  )
}

function Point({ done, text }: { done: boolean; text: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${done ? 'border-green-700 bg-green-700 text-white' : 'border-gray-400'}`}>
        {done ? <Check className="h-4 w-4" aria-hidden /> : null}
      </span>
      {text}
    </li>
  )
}
