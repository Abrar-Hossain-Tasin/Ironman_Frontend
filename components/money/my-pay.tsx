'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Dialog, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { dayText, momentText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
import type { WagePaid } from '@/types/money'

/** What somebody who works here was paid. "I got it" is the signature, "I did not get it" goes to the owner at once. */
export function MyPay() {
  const paidHere = useRight('OWN_PAY')
  const [wages, setWages] = useState<WagePaid[]>([])
  const [missing, setMissing] = useState<WagePaid | null>(null)
  const { busy, run } = useAction()

  const load = useCallback(async () => {
    if (paidHere) setWages(await apiFetch<WagePaid[]>('/users/me/wages').catch(() => []))
  }, [paidHere])
  useEffect(() => {
    void load()
  }, [load])

  const answer = (wage: WagePaid, received: boolean, note?: string) =>
    run(async () => {
      setWages(await apiFetch<WagePaid[]>(`/users/me/wages/${wage.id}`, { method: 'PUT', body: { received, note } }))
      setMissing(null)
    }, received ? 'Thank you' : 'The accounts admin and the owner know it now')

  if (!wages.length) return null
  return (
    <section className="rounded-lg border border-ironman-navy-100 bg-white p-4 shadow-soft" aria-label="My pay">
      <h2 className="text-lg font-bold text-ironman-navy">What you were paid</h2>
      <ul className="mt-2 divide-y divide-ironman-navy-100">
        {wages.map((wage) => (
          <li key={wage.id} className="py-3 text-gray-700">
            <strong className="text-lg text-ironman-navy">{formatBdt(wage.amount)}</strong> for {dayText(wage.from, false)} to {dayText(wage.until, false)}
            <span className="block text-sm">
              Written down by {wage.paidBy}, {momentText(wage.at)}
            </span>
            {wage.notReceived ? <span className="block text-sm font-semibold text-ironman-red">You did not get it: “{wage.notReceived}”. The accounts admin and the owner know it.</span> : null}
            {wage.receivedAt ? (
              <span className="block text-sm font-semibold text-green-700">You got it, {momentText(wage.receivedAt)}</span>
            ) : (
              <span className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={mainButton} disabled={busy} aria-label={`I got ${formatBdt(wage.amount)}`} onClick={() => void answer(wage, true)}>
                  I got it
                </button>
                {wage.notReceived ? null : (
                  <button type="button" className={plainButton} disabled={busy} aria-label={`I did not get ${formatBdt(wage.amount)}`} onClick={() => setMissing(wage)}>
                    I did not get it
                  </button>
                )}
              </span>
            )}
          </li>
        ))}
      </ul>
      {missing ? <NotReceived wage={missing} busy={busy} onSend={(note) => void answer(missing, false, note)} onClose={() => setMissing(null)} /> : null}
    </section>
  )
}

function NotReceived({ wage, busy, onSend, onClose }: { wage: WagePaid; busy: boolean; onSend: (note: string) => void; onClose: () => void }) {
  const [note, setNote] = useState('')

  function send(event: FormEvent) {
    event.preventDefault()
    onSend(note.trim())
  }

  return (
    <Dialog title={`You did not get ${formatBdt(wage.amount)}?`} save={busy ? 'Sending…' : 'Tell the owner'} busy={busy || !note.trim()} onSubmit={send} onClose={onClose}>
      <p className="text-gray-700">The accounts admin and the owner get a message at once. It stays in the list with your name.</p>
      <ReasonField label="What happened?" value={note} onChange={setNote} often={['Nobody gave me money', 'It was less than that']} />
    </Dialog>
  )
}
