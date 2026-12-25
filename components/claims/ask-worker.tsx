'use client'

import { useState, type FormEvent } from 'react'
import { Choice } from '@/components/ui/choice'
import { Dialog, Field, inputStyle } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { amountInput } from '@/lib/money'
import { useAction } from '@/lib/use-action'

type AskWorkerProps = {
  issueId?: string
  envelopeId?: string
  people: { id: string; name: string; what?: string }[]
  loss: number
  about: string
  onDone: () => void
  onClose: () => void
}

/** The first step to a cut from a pay: the person reads what happened and answers. Nothing is cut here. */
export function AskWorker({ issueId, envelopeId, people, loss, about, onDone, onClose }: AskWorkerProps) {
  const [workerId, setWorkerId] = useState(people.length === 1 ? people[0].id : '')
  const [amount, setAmount] = useState(loss > 0 ? String(loss) : '')
  const [record, setRecord] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch('/admin/pay-cuts', { method: 'POST', body: { workerId, issueId, envelopeId, loss: Number(amount), record: record.trim() } })
      onDone()
    }, 'Sent. You decide after the answer')
  }

  return (
    <Dialog title={`Ask about ${about}`} save={busy ? 'Sending…' : 'Send'} busy={busy || !workerId || !record.trim()} onSubmit={save} onClose={onClose}>
      <p className="text-gray-700">Nothing is cut from a pay now. The person reads this and answers. After that you decide, and you can also cut nothing.</p>
      <Choice label="Who?" options={people.map((person) => [person.id, person.what ? `${person.name}, ${person.what}` : person.name])} chosen={[workerId]} onChoose={setWorkerId} />
      <Field label="What the shop has lost, in taka">
        <input {...amountInput} min={1} className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      <Field label="What happened?">
        <textarea className={inputStyle} rows={3} required maxLength={1000} value={record} onChange={(event) => setRecord(event.target.value)} />
      </Field>
    </Dialog>
  )
}
