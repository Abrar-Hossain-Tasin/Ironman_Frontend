'use client'

import { useEffect, useState } from 'react'
import { Download, Mail } from 'lucide-react'
import { CorrectPayment } from '@/components/money/correct-payment'
import { MoneyBack } from '@/components/orders/money-back'
import { plainButton } from '@/components/ui/form'
import { PaymentBadge } from '@/components/ui/status-badge'
import { apiFetch, loadFile } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { momentText } from '@/lib/days'
import { saveFile } from '@/lib/phone'
import { useAction } from '@/lib/use-action'
import { cn, formatBdt } from '@/lib/utils'
import type { OrderResponse, PaymentResponse } from '@/types'

type PaymentPanelProps = {
  order: OrderResponse
  /** The office sees who took the money, and what was struck out. */
  forOffice?: boolean
  onChanged?: (order: OrderResponse) => void
  children?: React.ReactNode
}

/** What is paid, what is due, and the receipt. */
export function PaymentPanel({ order, forOffice = false, onChanged, children }: PaymentPanelProps) {
  const { money } = order
  /** A piece is missing or follows later. The amount for the door stands first, because nobody pays the other one now. */
  const isPartDue = money.due > 0 && money.due !== money.dueNow && money.dueNow >= 0 && order.status !== 'cancelled'
  const [payments, setPayments] = useState<PaymentResponse[]>([])
  const { busy, run } = useAction()
  const corrects = useRight('CHECK_PAYMENTS') && forOffice && onChanged
  const shown = payments.filter((payment) => forOffice || payment.state !== 'struck_out')
  const hasReceipt = money.paid > 0 || order.status === 'delivered' || order.status === 'closed'

  useEffect(() => {
    apiFetch<PaymentResponse[]>(`/orders/${order.id}/payments`).then(setPayments, () => {})
  }, [order])

  return (
    <section className="card p-5 sm:p-6" aria-label="Payment">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="heading">Payment</h2>
        <p className={cn('text-xl font-bold', isPartDue && money.dueNow === 0 ? 'text-good' : money.due > 0 ? 'text-bad' : money.notChecked > 0 ? 'text-warn' : 'text-good')}>
          {isPartDue ? `Due now ${formatBdt(money.dueNow)}` : money.due > 0 ? `Due ${formatBdt(money.due)}` : money.due < 0 ? `${formatBdt(-money.due)} to be refunded` : money.notChecked > 0 ? 'Not verified yet' : money.paid > 0 ? 'Paid' : 'No balance due'}
        </p>
      </div>
      {isPartDue ? (
        <p className="mt-1 text-sm text-muted">
          <span>{`The whole order costs ${formatBdt(order.totalAmount)}, but not every piece is back yet.`}</span> <span>{forOffice ? 'At the door the customer pays only for the items that we return.' : 'At the door you pay only for the items that we return.'}</span>
        </p>
      ) : null}
      {money.notChecked > 0 && !forOffice ? <p className="mt-1 text-sm text-muted">We will verify your bKash transaction by the next morning and send you a message. {order.status === 'cancelled' ? 'If we find it, you will receive the money back within 5 working days.' : 'If we cannot find it, the amount will be due again.'}</p> : null}
      {money.due < 0 && money.notChecked === 0 && !forOffice ? <p className="mt-1 text-sm text-muted">You will receive your refund within 5 working days.</p> : null}

      {shown.length ? (
        <ul className="lines mt-3 text-sm text-muted">
          {shown.map((payment) => (
            <li key={payment.id} className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 py-2">
              <div className="min-w-0 flex-1 basis-44">
                <p className="font-bold">
                  {formatBdt(payment.amount)} {payment.method === 'cash' ? 'in cash' : `with bKash, ${payment.transactionId}`}
                </p>
                <p>
                  {momentText(payment.collectedAt)}, from {payment.paidBy}
                  {payment.collectedBy !== payment.paidBy ? `, taken by ${payment.collectedBy}` : ''}
                  {forOffice && payment.checkedBy ? `, checked by ${payment.checkedBy}` : ''}
                  {forOffice && payment.cashIsWith ? `. Now ${payment.cashIsWith}` : ''}
                </p>
                {forOffice && payment.note ? <p>“{payment.note}”</p> : null}
                {forOffice && payment.struckBy && payment.struckAt ? <p>{`Struck out by ${payment.struckBy}, ${momentText(payment.struckAt)}`}</p> : null}
              </div>
              <div className="flex flex-none flex-col items-end gap-2">
                <PaymentBadge payment={forOffice ? payment : { ...payment, cashIsWith: null }} />
                {corrects ? <CorrectPayment payment={payment} onDone={async () => corrects(await apiFetch<OrderResponse>(`/orders/${order.id}`))} /> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {children}
      <MoneyBack order={order} onChanged={onChanged} />

      {hasReceipt ? (
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" disabled={busy} className={plainButton} onClick={() => void run(async () => saveFile(await loadFile(`/orders/${order.id}/receipt`), `Receipt ${order.orderNumber}.pdf`))}>
            <Download className="h-4 w-4" aria-hidden />
            Receipt
          </button>
          {order.customer.email ? (
            <button type="button" disabled={busy} className={plainButton} onClick={() => void run(() => apiFetch(`/orders/${order.id}/send-receipt`, { method: 'POST' }), `The receipt will be sent to ${order.customer.email}`)}>
              <Mail className="h-4 w-4" aria-hidden />
              {forOffice ? 'Send it to the customer' : 'Send by email'}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
