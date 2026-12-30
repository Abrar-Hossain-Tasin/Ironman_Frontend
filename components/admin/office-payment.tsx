'use client'

import { useState, type FormEvent } from 'react'
import { Dialog, Field, inputStyle, plainButton, ReasonField } from '@/components/ui/form'
import { TrxField } from '@/components/money/trx-field'
import { AmountInput } from '@/components/ui/amount-input'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { momentText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
import type { OrderResponse, PaidWith } from '@/types'

type OfficePaymentProps = { order: OrderResponse; onChanged: (order: OrderResponse) => void }

/** The accounts admin writes down money that came in here. Only the owner lets somebody pay later. */
export function OfficePayment({ order, onChanged }: OfficePaymentProps) {
  const checksPayments = useRight('CHECK_PAYMENTS')
  const allowsLater = useRight('PAY_LATER')
  const asksLater = useRight('ASK_PAY_LATER') && !allowsLater
  const [open, setOpen] = useState<'payment' | 'later' | 'no' | 'ask' | null>(null)
  const asked = order.payLaterAsked
  /** Somebody waits at a door for a yes or a no. */
  const isWaiting = allowsLater && !order.payLater && asked?.answer === null
  const isWithUs = !['delivered', 'closed', 'cancelled'].includes(order.status)

  return (
    <>
      {order.payLater ? <p className="note-warn mt-3 text-sm">May pay later: “{order.payLater}”</p> : null}
      {asked && !order.payLater ? (
        <p className="note-warn mt-3 text-sm">
          {asked.by} asks: “{asked.question}”, {momentText(asked.at)}. {asked.answer === false ? 'The owner has declined.' : 'The owner has not answered yet.'}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-3">
        {checksPayments && order.money.due > 0 && order.status !== 'cancelled' ? (
          <button type="button" className={plainButton} onClick={() => setOpen('payment')}>
            Record a payment
          </button>
        ) : null}
        {allowsLater && isWithUs && (order.payLater || order.money.due > 0) ? (
          <button type="button" className={plainButton} onClick={() => setOpen('later')}>
            {order.payLater ? 'Require payment at the door again' : isWaiting ? 'Yes, later' : 'Allow payment later'}
          </button>
        ) : null}
        {isWaiting && isWithUs ? (
          <button type="button" className={plainButton} onClick={() => setOpen('no')}>
            No, now
          </button>
        ) : null}
        {asksLater && isWithUs && !order.payLater && order.money.due > 0 && (!asked || asked.answer !== null) ? (
          <button type="button" className={plainButton} onClick={() => setOpen('ask')}>
            Ask the owner to allow later payment
          </button>
        ) : null}
      </div>
      {open === 'payment' ? <PaymentDialog order={order} onChanged={onChanged} onClose={() => setOpen(null)} /> : null}
      {open === 'ask' ? <AskDialog order={order} onChanged={onChanged} onClose={() => setOpen(null)} /> : null}
      {open === 'later' || open === 'no' ? <LaterDialog order={order} allowed={open === 'later' && !order.payLater} onChanged={onChanged} onClose={() => setOpen(null)} /> : null}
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

      onChanged(
        await apiFetch<OrderResponse>(`/payments/orders/${order.id}`, {
          method: 'POST',
          body: { method, amount: Number(amount), paidBy: paidBy.trim(), transactionId: method === 'bkash' ? transactionId : null, note: note.trim() || null }
        })
      )
      onClose()
    }, method === 'cash' ? 'Saved' : 'Saved. The transaction has been added to the verification list.')
  }

  return (
    <Dialog title={`Payment for ${order.orderNumber}`} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <p className="text-sm text-muted">Use this only for cash paid in the shop or a bKash transaction reported by the customer. Delivery men record their own collections.</p>
      <Field label="How">
        <select className={inputStyle} value={method} onChange={(event) => setMethod(event.target.value as PaidWith)}>
          <option value="cash">Cash, in the shop</option>
          <option value="bkash">bKash</option>
        </select>
      </Field>
      <Field label={`Amount in taka, ${formatBdt(order.money.due)} are due`}>
        <AmountInput className={inputStyle} min={1} max={order.money.due} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      {method === 'bkash' ? (
        <TrxField label="Transaction number (TrxID)" value={transactionId} onChange={setTransactionId} />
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
    }, 'The owner has been asked')
  }

  return (
    <Dialog title="Ask the owner" save={busy ? 'Sending…' : 'Send'} busy={busy || !question.trim()} onSubmit={save} onClose={onClose}>
      <p className="text-sm text-muted">{formatBdt(order.money.due)} are due. The owner answers on the phone.</p>
      <ReasonField value={question} onChange={setQuestion} often={['Pays at the end of the month', 'Has no money at home today']} label="Reason for paying later" />
    </Dialog>
  )
}

function LaterDialog({ order, allowed, onChanged, onClose }: DialogProps & { allowed: boolean }) {
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()
  const isAnswer = !allowed && !order.payLater

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onChanged(await apiFetch<OrderResponse>(`/admin/orders/${order.id}/pay-later`, { method: 'PUT', body: { allowed, reason: reason.trim() } }))
      onClose()
    }, 'Saved')
  }

  return (
    <Dialog title={allowed ? 'Allow the customer to pay later?' : isAnswer ? 'No, the customer pays now?' : 'Require payment at the door again?'} save={busy ? 'Saving…' : 'Yes'} busy={busy} onSubmit={save} onClose={onClose}>
      <p className="text-sm text-muted">
        {allowed ? `The delivery man hands over the parcel although ${formatBdt(order.money.due)} are due. The order stays open until it is paid.` : 'The parcel is handed over only against full payment.'}
      </p>
      <ReasonField value={reason} onChange={setReason} often={allowed ? ['A regular customer', 'Pays at the end of the month'] : isAnswer ? ['Has not paid before', 'Too much money'] : ['Decision changed']} label="Reason (visible to the office)" />
    </Dialog>
  )
}
