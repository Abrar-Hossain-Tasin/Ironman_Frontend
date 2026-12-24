'use client'

import { useEffect, useState } from 'react'
import { Download, Mail } from 'lucide-react'
import { MoneyBack } from '@/components/orders/money-back'
import { plainButton } from '@/components/ui/form'
import { PaymentBadge } from '@/components/ui/status-badge'
import { apiFetch, loadFile } from '@/lib/api'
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
  const [payments, setPayments] = useState<PaymentResponse[]>([])
  const { busy, run } = useAction()
  const shown = payments.filter((payment) => forOffice || payment.state !== 'struck_out')
  const hasReceipt = money.paid > 0 || order.status === 'delivered' || order.status === 'closed'

  useEffect(() => {
    apiFetch<PaymentResponse[]>(`/orders/${order.id}/payments`).then(setPayments, () => {})
  }, [order])

  return (
    <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft" aria-label="Payment">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-bold text-ironman-navy">Payment</h2>
        <p className={cn('text-xl font-bold', money.due > 0 ? 'text-ironman-red' : money.notChecked > 0 ? 'text-yellow-800' : 'text-green-700')}>
          {money.due > 0 ? `Due ${formatBdt(money.due)}` : money.due < 0 ? `${formatBdt(-money.due)} to give back` : money.notChecked > 0 ? 'Not checked yet' : money.paid > 0 ? 'Paid' : 'Nothing due'}
        </p>
      </div>
      {money.due !== money.dueNow && money.dueNow >= 0 && order.status !== 'cancelled' ? (
        <p className="mt-1 text-sm text-gray-700">At the door {formatBdt(money.dueNow)}, because a piece is missing. {forOffice ? '' : 'You do not pay for what we do not bring.'}</p>
      ) : null}
      {money.notChecked > 0 && !forOffice ? <p className="mt-1 text-sm text-gray-700">We look up your bKash number by the next morning, and you get a message. If it is not in our list, the amount is due again.</p> : null}
      {money.due < 0 && !forOffice ? <p className="mt-1 text-sm text-gray-700">You get it back within 5 working days.</p> : null}

      {shown.length ? (
        <ul className="mt-3 divide-y divide-ironman-navy-100 text-sm text-gray-700">
          {shown.map((payment) => (
            <li key={payment.id} className="flex items-start justify-between gap-3 py-2">
              <div>
                <p className="font-semibold text-ironman-navy">
                  {formatBdt(payment.amount)} {payment.method === 'cash' ? 'in cash' : `with bKash, ${payment.transactionId}`}
                </p>
                <p>
                  {momentText(payment.collectedAt)}, from {payment.paidBy}
                  {payment.collectedBy !== payment.paidBy ? `, taken by ${payment.collectedBy}` : ''}
                  {forOffice && payment.checkedBy ? `, checked by ${payment.checkedBy}` : ''}
                  {forOffice && payment.cashIsWith ? `. Now ${payment.cashIsWith}` : ''}
                </p>
                {forOffice && payment.note ? <p>“{payment.note}”</p> : null}
              </div>
              <PaymentBadge state={payment.state} />
            </li>
          ))}
        </ul>
      ) : null}

      {children}
      <MoneyBack order={order} onChanged={onChanged} />

      {hasReceipt ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={busy} className={`${plainButton} inline-flex items-center gap-2`} onClick={() => void run(async () => saveFile(await loadFile(`/orders/${order.id}/receipt`), `Receipt ${order.orderNumber}.pdf`))}>
            <Download className="h-4 w-4" aria-hidden />
            Receipt
          </button>
          {order.customer.email ? (
            <button type="button" disabled={busy} className={`${plainButton} inline-flex items-center gap-2`} onClick={() => void run(() => apiFetch(`/orders/${order.id}/send-receipt`, { method: 'POST' }), `The receipt goes to ${order.customer.email}`)}>
              <Mail className="h-4 w-4" aria-hidden />
              {forOffice ? 'Send it to the customer' : 'Send it by e-mail'}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
