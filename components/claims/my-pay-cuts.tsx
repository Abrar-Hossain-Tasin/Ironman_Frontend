'use client'

import { useCallback, useEffect, useState } from 'react'
import { inputStyle, mainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { momentText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
import type { PayCut } from '@/types/claims'

/** Something is lost or damaged, and the owner asks. The person answers first, and only then something is decided. */
export function MyPayCuts() {
  const paidHere = useRight('OWN_PAY')
  const [cuts, setCuts] = useState<PayCut[]>([])

  const load = useCallback(async () => {
    if (paidHere) setCuts(await apiFetch<PayCut[]>('/users/me/pay-cuts').catch(() => []))
  }, [paidHere])
  useEffect(() => {
    void load()
  }, [load])

  if (!cuts.length) return null
  return (
    <section className="rounded-lg border border-ironman-navy-100 bg-white p-4 shadow-soft" aria-label="The owner asks you">
      <h2 className="text-lg font-bold text-ironman-navy">The owner asks you</h2>
      <ul className="mt-2 divide-y divide-ironman-navy-100">
        {cuts.map((cut) => (
          <li key={cut.id} className="py-3 text-gray-700">
            <p className="font-bold text-ironman-navy">{cut.about}</p>
            <p>
              “{cut.record}” The shop has lost {formatBdt(cut.loss)}. {cut.openedBy}, {momentText(cut.shownAt)}
            </p>
            {cut.answer ? <p className="mt-1">You said: “{cut.answer}”</p> : <Answer cut={cut} onSaved={() => void load()} />}
            {cut.cut === null ? (
              cut.answer ? <p className="mt-1 text-sm">The owner has not decided yet. Nothing is cut before that.</p> : null
            ) : (
              <p className="mt-1 font-semibold text-ironman-navy">
                {cut.cut ? `${formatBdt(cut.cut)} are taken off your pay` : 'Nothing is taken off your pay'}: “{cut.decision}”, {cut.decidedBy}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Answer({ cut, onSaved }: { cut: PayCut; onSaved: () => void }) {
  const [text, setText] = useState('')
  const { busy, run } = useAction()
  return (
    <div className="mt-2 space-y-2">
      <label className="block font-semibold text-ironman-navy">
        What happened? Nothing is cut before you have answered.
        <textarea className={`${inputStyle} font-normal`} rows={3} maxLength={1000} value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <button
        type="button"
        className={mainButton}
        disabled={busy || !text.trim()}
        onClick={() =>
          void run(async () => {
            await apiFetch(`/users/me/pay-cuts/${cut.id}`, { method: 'PUT', body: { text: text.trim() } })
            onSaved()
          }, 'The owner has your answer now')
        }
      >
        {busy ? 'Sending…' : 'Send my answer'}
      </button>
    </div>
  )
}
