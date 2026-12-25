'use client'

import { useState, type FormEvent } from 'react'
import { Dialog, Field, inputStyle, plainButton, ReasonField } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { momentText } from '@/lib/days'
import { bkashNumber } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { formatBdt, latinDigits } from '@/lib/utils'
import type { OrderResponse, PaidWith } from '@/types'

type OfficePaymentProps = { order: OrderResponse; onChanged: (order: OrderResponse) => void }

/** The accounts admin writes down money that came in here. Only the owner lets somebody pay later. */
export function OfficePayment({ order, onChanged }: OfficePaymentProps) {
  const checksPayments = useRight('CHECK_PAYMENTS')
  const allowsLater = useRight('PAY_LATER')
  const asksLater = useRight('ASK_PAY_LATER') && !allowsLater
  const [open, setOpen] = useState<'payment' | 'later' | 'ask' | null>(null)
  const asked = order.payLaterAsked
  const isWithUs = !['delivered', 'closed', 'cancelled'].includes(order.status)

  return (
    <>
      {order.payLater ? <p className="mt-3 rounded-lg bg-yellow-50 px-3 py-2 text-sm text-gray-700">May pay later: “{order.payLater}”</p> : null}
      {asked && !order.payLater ? (
        <p className="mt-3 rounded-lg bg-yellow-50 px-3 py-2 text-sm text-gray-700">
          {asked.by} asks: “{asked.question}”, {momentText(asked.at)}. {asked.answer === false ? 'The owner says no.' : 'The owner has not answered yet.'}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {checksPayments && order.money.due > 0 && order.status !== 'cancelled' ? (
          <button type="button" className={plainButton} onClick={() => setOpen('payment')}>
            Write down a payment
          </button>
        ) : null}
        {allowsLater && isWithUs && (order.payLater || order.money.due > 0) ? (
          <button type="button" className={plainButton} onClick={() => setOpen('later')}>
            {order.payLater ? 'Has to pay at the door again' : 'Let the customer pay later'}
          </button>
        ) : null}
        {asksLater && isWithUs && !order.payLater && order.money.due > 0 && (!asked || asked.answer !== null) ? (
          <button type="button" className={plainButton} onClick={() => setOpen('ask')}>
            Ask the owner: may they pay later?
          </button>
        ) : null}
      </div>
      {open === 'payment' ? <PaymentDialog order={order} onChanged={onChanged} onClose={() => setOpen(null)} /> : null}
      {open === 'ask' ? <AskDialog order={order} onChanged={onChanged} onClose={() => setOpen(null)} /> : null}
      {open === 'later' ? <LaterDialog order={order} onChanged={onChanged} onClose={() => setOpen(null)} /> : null}
    </>
  )
}

type DialogProps = OfficePaymentProps & { onClose: () => void }

function PaymentDialog({ order, onChanged, onClose }: DialogProps) {
  const [method, setMethod] = useState<PaidWith>('cash')
  const [amount, setAmount] = useState(String(order.money.due))
  const [paidBy, setPaidBy] = useState(order.customer.fullName)
  const [transactionId, setTransactionId] = useState('')
  const [note, setNote] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      if (method === 'bkash' && !bkashNumber.test(transactionId)) throw new Error('The transaction number has 6 to 20 letters and digits.')
      onChanged(
        await apiFetch<OrderResponse>(`/payments/orders/${order.id}`, {
          method: 'POST',
          body: { method, amount: Number(amount), paidBy: paidBy.trim(), transactionId: method === 'bkash' ? transactionId : null, note: note.trim() || null }
        })
      )
      onClose()
    }, method === 'cash' ? 'Saved' : 'Saved. The number is on the list to check.')
  }

  return (
    <Dialog title={`Payment for ${order.orderNumber}`} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <p className="text-sm text-gray-700">Only for cash that was paid in the shop, or a bKash number that the customer told you. What a delivery man takes, he writes down himself.</p>
      <Field label="How">
        <select className={inputStyle} value={method} onChange={(event) => setMethod(event.target.value as PaidWith)}>
          <option value="cash">Cash, in the shop</option>
          <option value="bkash">bKash</option>
        </select>
      </Field>
      <Field label={`Amount in taka, ${formatBdt(order.money.due)} are due`}>
        <input className={inputStyle} type="number" required min={1} max={order.money.due} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      {method === 'bkash' ? (
        <Field label="Transaction number">
          <input className={inputStyle} required maxLength={20} value={transactionId} onChange={(event) => setTransactionId(latinDigits(event.target.value).replace(/\s/g, '').toUpperCase())} />
        </Field>
      ) : null}
      <Field label="Paid by">
        <input className={inputStyle} required maxLength={120} value={paidBy} onChange={(event) => setPaidBy(event.target.value)} />
      </Field>
      <Field label="Note (optional)">
        <input className={inputStyle} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
      </Field>
    </Dialog>
  )
}

function AskDialog({ order, onChanged, onClose }: DialogProps) {
  const [question, setQuestion] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(`/orders/${order.id}/pay-later-question`, { method: 'POST', body: { text: question.trim() } })
      onChanged(await apiFetch<OrderResponse>(`/orders/${order.id}`))
      onClose()
    }, 'The owner has the question now')
  }

  return (
    <Dialog title="Ask the owner" save={busy ? 'Sending…' : 'Send'} busy={busy || !question.trim()} onSubmit={save} onClose={onClose}>
      <p className="text-sm text-gray-700">{formatBdt(order.money.due)} are due. The owner answers on the phone.</p>
      <ReasonField value={question} onChange={setQuestion} often={['Pays at the end of the month', 'Has no money at home today']} label="Why later?" />
    </Dialog>
  )
}

function LaterDialog({ order, onChanged, onClose }: DialogProps) {
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()
  const allowed = !order.payLater

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onChanged(await apiFetch<OrderResponse>(`/admin/orders/${order.id}/pay-later`, { method: 'PUT', body: { allowed, reason: reason.trim() } }))
      onClose()
    }, 'Saved')
  }

  return (
    <Dialog title={allowed ? 'Let the customer pay later?' : 'Pay at the door again?'} save={busy ? 'Saving…' : 'Yes'} busy={busy} onSubmit={save} onClose={onClose}>
      <p className="text-sm text-gray-700">
        {allowed ? `The delivery man hands over the parcel although ${formatBdt(order.money.due)} are due. The order stays open until it is paid.` : 'The parcel is handed over only for the whole amount.'}
      </p>
      <ReasonField value={reason} onChange={setReason} often={allowed ? ['A regular customer', 'Pays at the end of the month'] : ['Changed my mind']} label="Reason, the office reads it" />
    </Dialog>
  )
}
