'use client'

import { useState, type FormEvent } from 'react'
import { Choice } from '@/components/ui/choice'
import { AmountInput } from '@/components/ui/amount-input'
import { Dialog, Field, inputStyle, plainButton, ReasonField } from '@/components/ui/form'
import { Sure } from '@/components/ui/sure'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
import type { PaymentResponse } from '@/types'

/** For a payment that counts but was written down wrong. The wrong entry stays readable, and the customer is told. */
export function CorrectPayment({ payment, onDone }: { payment: PaymentResponse; onDone: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  if (payment.state !== 'received' && payment.state !== 'to_check') return null

  return (
    <>
      <button type="button" className={plainButton} aria-label={`Correct the payment of ${formatBdt(payment.amount)}`} onClick={() => setOpen(true)}>
        Incorrect entry
      </button>
      {open ? <CorrectionDialog payment={payment} onDone={onDone} onClose={() => setOpen(false)} /> : null}
    </>
  )
}

function CorrectionDialog({ payment, onDone, onClose }: { payment: PaymentResponse; onDone: () => Promise<void>; onClose: () => void }) {
  const [wrong, setWrong] = useState<'amount' | 'all'>('amount')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(`/payments/${payment.id}/strike-out`, { method: 'PUT', body: { reason: reason.trim(), amount: wrong === 'amount' ? Number(amount) : null } })
      onClose()
      await onDone()
    }, `Corrected. ${payment.customer} will receive a message.`)
  }

  return (
    <Dialog title={`Correct the payment of ${formatBdt(payment.amount)}`} save={busy ? 'Saving…' : 'Correct it'} busy={busy || !reason.trim()} onSubmit={save} onClose={onClose}>
      <Choice label="What is wrong?" options={[['amount', 'Wrong amount'], ['all', 'This payment never came']]} chosen={[wrong]} onChoose={setWrong} />
      {wrong === 'amount' ? (
        <>
          <Field label="Right amount in taka">
            <AmountInput min={0.01} className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
          </Field>
          <SureAboutOther typed={amount} before={payment.amount} />
        </>
      ) : null}
      <ReasonField label="Reason" value={reason} onChange={setReason} often={['Typing mistake', 'Wrong order', 'Recorded twice']} />
      <p className="text-sm text-muted">The wrong entry stays in the list, struck out under your name.</p>
    </Dialog>
  )
}

/** One digit too many makes a big sum, and one that is missing leaves the customer with a debt. So another amount than before needs a second yes. */
export function SureAboutOther({ typed, before }: { typed: string; before: number }) {
  const now = Number(typed)
  if (!(now > 0) || now === before) return null
  return (
    <Sure key={typed}>
      {now > before
        ? `Yes, ${formatBdt(now)} is right. That is ${formatBdt(now - before)} more than before.`
        : `Yes, ${formatBdt(now)} is right. That is ${formatBdt(before - now)} less than before, and the customer has to pay it again.`}
    </Sure>
  )
}
