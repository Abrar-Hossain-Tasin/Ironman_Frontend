'use client'

import { useEffect, useState } from 'react'
import { Check, Phone } from 'lucide-react'
import { bigMain, bigPlain } from '@/components/ui/form'
import { clockText } from '@/lib/days'
import { callsOf, useDoorAction, useSaved } from '@/lib/door'
import { localPhone } from '@/lib/utils'
import type { DoorStop } from '@/types'

/** If the list of visits is from before the office could choose it. */
const USUAL_WAIT = 5
/** Two calls in the same moment are one call. */
const MINUTES_BETWEEN_CALLS = 1

const countdown = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

type NobodyHomeProps = { door: DoorStop; onDone: () => void; onBack: () => void }

/** Two calls and some minutes. After that the visit is over, and the customer chooses a new time. */
export function NobodyHome({ door, onDone, onBack }: NobodyHomeProps) {
  const { stop, waitMinutes = USUAL_WAIT } = door
  const [calls, saveCalls] = useSaved<string[]>(callsOf(stop.id), [])
  const [now, setNow] = useState(() => Date.now())
  const { busy, send } = useDoorAction(door, () => {
    saveCalls(null)
    onDone()
  })

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const waitUntil = new Date(stop.arrivedAt ?? now).getTime() + waitMinutes * 60000
  const secondsLeft = Math.ceil((waitUntil - now) / 1000)
  const ready = calls.length >= 2 && secondsLeft <= 0
  const secondsToCall = calls.length === 1 ? Math.ceil((new Date(calls[0]).getTime() + MINUTES_BETWEEN_CALLS * 60000 - now) / 1000) : 0

  const finish = () => send('nobody-home', { firstCallAt: calls[0], secondCallAt: calls[1] }, 'Saved. The customer chooses a new time.', true)

  return (
    <section className="card max-w-xl space-y-5 p-5" aria-label="Nobody opens">
      <p className="text-lg">{stop.place?.contactName}: call twice, one minute apart, and wait {waitMinutes === 1 ? '1 minute' : `${waitMinutes} minutes`}.</p>

      {secondsToCall > 0 ? (
        <button type="button" className={bigPlain} disabled>
          <Phone className="h-5 w-5" aria-hidden />
          <span>Call again in {countdown(secondsToCall)}</span>
        </button>
      ) : (
        <a href={`tel:${stop.place?.contactPhone}`} className={calls.length < 2 ? bigMain : bigPlain} onClick={() => saveCalls(calls.length < 2 ? [...calls, new Date().toISOString()] : calls)}>
          <Phone className="h-5 w-5" aria-hidden />
          {calls.length === 0 ? 'Call' : calls.length === 1 ? 'Call again' : 'Call once more'} {localPhone(stop.place?.contactPhone)}
        </a>
      )}

      <ul className="space-y-3 text-lg">
        <Point done={calls.length > 0} text={calls[0] ? `Called at ${clockText(calls[0])}` : 'First call'} />
        <Point done={calls.length > 1} text={calls[1] ? `Called at ${clockText(calls[1])}` : 'Second call'} />
        <Point
          done={secondsLeft <= 0}
          text={secondsLeft <= 0 ? 'You have waited long enough' : `Wait ${countdown(secondsLeft)} more`}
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
      <span className={`grid h-7 w-7 flex-none place-items-center rounded-full border-2 ${done ? 'border-good bg-good text-white' : 'border-edge'}`}>
        {done ? <Check className="h-4 w-4" aria-hidden /> : null}
      </span>
      {text}
    </li>
  )
}
