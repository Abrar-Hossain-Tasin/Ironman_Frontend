'use client'

import { useState, type FormEvent } from 'react'
import { AmountInput } from '@/components/ui/amount-input'
import { Dialog, Field, inputStyle, mainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { momentText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
import type { PayCut } from '@/types/claims'

/** What happened, what the person says, and the decision of the owner. */
export function PayCutCard({ cut, onChanged }: { cut: PayCut; onChanged: () => void }) {
  const decides = useRight('DECIDE')
  const [open, setOpen] = useState(false)
  return (
    <article className="card p-5 sm:p-6" aria-label={`${cut.worker}, ${cut.about}`}>
      <h3 className="font-bold">
        {cut.worker}: {cut.about}
      </h3>
      <p>The shop has lost {formatBdt(cut.loss)}. “{cut.record}”</p>
      <p className="text-sm">
        {cut.openedBy}, {momentText(cut.shownAt)}
      </p>
      {cut.answer ? (
        <p className="well mt-3 p-4">
          <strong>{cut.worker} says:</strong> “{cut.answer}”
        </p>
      ) : (
        <p className="mt-2 font-bold text-warn">{cut.worker} has not answered yet. Until then nothing can be decided.</p>
      )}
      {cut.cut === null ? (
        decides && cut.answer ? (
          <button type="button" className={`${mainButton} mt-3`} aria-label={`Decide about ${cut.worker}`} onClick={() => setOpen(true)}>
            Decide
          </button>
        ) : null
      ) : (
        <p className="mt-2">
          <strong>{cut.cut ? `${formatBdt(cut.cut)} less` : 'Nothing is cut'}</strong>: “{cut.decision}”, {cut.decidedBy}
          {cut.decidedAt ? `, ${momentText(cut.decidedAt)}` : ''}
        </p>
      )}
      {open ? <DecideDialog cut={cut} onDone={() => (setOpen(false), onChanged())} onClose={() => setOpen(false)} /> : null}
    </article>
  )
}

function DecideDialog({ cut, onDone, onClose }: { cut: PayCut; onDone: () => void; onClose: () => void }) {
  const [amount, setAmount] = useState('0')
  const [text, setText] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(`/admin/pay-cuts/${cut.id}`, { method: 'PUT', body: { amount: Number(amount), text: text.trim() } })
      onDone()
    }, 'Decided')
  }

  return (
    <Dialog title={`Decide about ${cut.worker}`} save={busy ? 'Saving…' : Number(amount) > 0 ? `Cut ${formatBdt(Number(amount))}` : 'Cut nothing'} busy={busy || !text.trim()} onSubmit={save} onClose={onClose}>
      <p className="note-warn text-sm">The labour law limits what may be cut from a pay. Please ask a lawyer before the first cut.</p>
      <Field label={`How much, in taka? 0 is nothing, at most ${formatBdt(cut.loss)}`}>
        <AmountInput min={0} max={cut.loss} className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      <Field label={`Why? ${cut.worker} reads it`}>
        <textarea className={inputStyle} rows={3} required maxLength={1000} value={text} onChange={(event) => setText(event.target.value)} />
      </Field>
      <p className="text-sm font-bold">A decision stays as it is. What you cut comes off the pay for the days around today.</p>
    </Dialog>
  )
}
