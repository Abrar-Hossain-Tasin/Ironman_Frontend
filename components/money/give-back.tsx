'use client'

import { useState, type FormEvent } from 'react'
import { TrxField } from '@/components/money/trx-field'
import { Choice } from '@/components/ui/choice'
import { AmountInput } from '@/components/ui/amount-input'
import { Dialog, Field, inputStyle, ReasonField } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { formatBdt, localPhone } from '@/lib/utils'
import type { OrderResponse, PaidWith } from '@/types'

type GiveBackProps = {
  orderId: string
  /** For a lost or damaged piece, what the owner has decided. */
  issueId?: string
  orderNumber: string
  customer: string
  tooMuch: number
  bkash?: string | null
  phone?: string | null
  reason?: string
  onDone: (order: OrderResponse) => void
  onClose: () => void
}

/** Written down after the money was sent. This page does not move any money. */
export function GiveBack({ orderId, issueId, orderNumber, customer, tooMuch, bkash, phone, reason: known = '', onDone, onClose }: GiveBackProps) {
  const [method, setMethod] = useState<PaidWith>('bkash')
  const [amount, setAmount] = useState(String(tooMuch))
  const [transactionId, setTransactionId] = useState('')
  const [signedBy, setSignedBy] = useState('')
  const [reason, setReason] = useState(known)
  const { busy, run } = useAction()
  const to = bkash ?? phone

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onDone(
        await apiFetch<OrderResponse>(issueId ? `/admin/issues/${issueId}/payments` : `/admin/orders/${orderId}/refunds`, {
          method: 'POST',
          body: { amount: Number(amount), method, transactionId: method === 'bkash' ? transactionId : null, signedBy: method === 'cash' ? signedBy.trim() : null, reason: reason.trim() }
        })
      )
    }, `Recorded. ${customer} will receive a message.`)
  }

  return (
    <Dialog title={`Money back: ${orderNumber}`} save={busy ? 'Saving…' : 'It is given back'} busy={busy || !reason.trim()} onSubmit={save} onClose={onClose}>
      <Choice label="Refund method" options={[['bkash', 'With bKash'], ['cash', 'In cash']]} chosen={[method]} onChoose={setMethod} />
      <p>
        <span>{method === 'cash' ? `First give ${formatBdt(tooMuch)} in cash to ${customer}, then write it down here.` : to ? `First send ${formatBdt(tooMuch)} to ${customer}, bKash ${localPhone(to)}, then write it down here.` : `First send ${formatBdt(tooMuch)} to ${customer}, then write it down here.`}</span> <span>This page does not move any money.</span>
      </p>
      <Field label={`Amount in taka, at most ${formatBdt(tooMuch)}`}>
        <AmountInput min={0.01} max={tooMuch} className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      {method === 'bkash' ? (
        <TrxField label="Transaction number of bKash" value={transactionId} onChange={setTransactionId} />
      ) : (
        <Field label="Who signed for the cash?">
          <input className={inputStyle} required maxLength={120} value={signedBy} onChange={(event) => setSignedBy(event.target.value)} />
        </Field>
      )}
      <ReasonField label="Reason" value={reason} onChange={setReason} often={issueId ? [] : ['The order was cancelled', 'Paid twice', 'A piece went back unwashed']} />
    </Dialog>
  )
}
