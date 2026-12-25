'use client'

import { useState, type FormEvent } from 'react'
import { Choice } from '@/components/ui/choice'
import { Dialog, Field, inputStyle, ReasonField } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { amountInput } from '@/lib/money'
import { bkashNumber } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { formatBdt, latinDigits, localPhone } from '@/lib/utils'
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
      if (method === 'bkash' && !bkashNumber.test(transactionId)) throw new Error('The transaction number has 6 to 20 letters and digits.')
      onDone(
        await apiFetch<OrderResponse>(issueId ? `/admin/issues/${issueId}/payments` : `/admin/orders/${orderId}/refunds`, {
          method: 'POST',
          body: { amount: Number(amount), method, transactionId: method === 'bkash' ? transactionId : null, signedBy: method === 'cash' ? signedBy.trim() : null, reason: reason.trim() }
        })
      )
    }, `Written down. ${customer} gets a message.`)
  }

  return (
    <Dialog title={`Money back: ${orderNumber}`} save={busy ? 'Saving…' : 'It is given back'} busy={busy || !reason.trim()} onSubmit={save} onClose={onClose}>
      <p className="text-gray-700">
        First send {formatBdt(tooMuch)} to {customer}
        {to ? `, bKash ${localPhone(to)}` : ''}, then write it down here. This page does not move any money.
      </p>
      <Choice label="How did it go back?" options={[['bkash', 'With bKash'], ['cash', 'In cash']]} chosen={[method]} onChoose={setMethod} />
      <Field label={`Amount in taka, at most ${formatBdt(tooMuch)}`}>
        <input {...amountInput} min={0.01} max={tooMuch} className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      {method === 'bkash' ? (
        <Field label="Transaction number of bKash">
          <input className={inputStyle} required maxLength={20} value={transactionId} onChange={(event) => setTransactionId(latinDigits(event.target.value).replace(/\s/g, '').toUpperCase())} />
        </Field>
      ) : (
        <Field label="Who signed for the cash?">
          <input className={inputStyle} required maxLength={120} value={signedBy} onChange={(event) => setSignedBy(event.target.value)} />
        </Field>
      )}
      <ReasonField label="Reason" value={reason} onChange={setReason} often={issueId ? [] : ['The order was cancelled', 'Paid twice', 'A piece went back unwashed']} />
    </Dialog>
  )
}
