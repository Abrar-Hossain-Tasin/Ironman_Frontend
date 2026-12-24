'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Download } from 'lucide-react'
import { Dialog, Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { PaymentBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { momentText, today } from '@/lib/days'
import { saveFile } from '@/lib/phone'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt, localPhone } from '@/lib/utils'
import type { PaymentResponse, PaymentsResponse } from '@/types'

/** First the bKash numbers that wait, then everything that came in. */
export function AdminPayments() {
  const [from, setFrom] = useState(today())
  const [to, setTo] = useState(today())
  const [data, setData] = useState<PaymentsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    try {
      setData(await apiFetch<PaymentsResponse>(`/payments?from=${from}&to=${to}`))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The payments could not be loaded.')
    }
  }, [from, to])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30)

  const shown = useMemo(() => {
    const words = search.trim().toLowerCase()
    return (data?.payments ?? []).filter((payment) =>
      [payment.orderNumber, payment.customer, payment.transactionId, payment.collectedBy, payment.paidBy, payment.method].some((text) => text?.toLowerCase().includes(words))
    )
  }, [data, search])

  /** What was looked for counts, for example only what Sohel took. */
  const sum = (method: PaymentResponse['method']) => shown.filter((payment) => payment.method === method && payment.state === 'received').reduce((all, payment) => all + payment.amount, 0)

  if (!data) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={6} />

  return (
    <div className="space-y-6">
      <ToCheck payments={data.toCheck} onChecked={load} />

      <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft" aria-label="All payments">
        <h2 className="text-lg font-bold text-ironman-navy">What came in</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[auto_auto_1fr]">
          <Field label="From">
            <input type="date" className={inputStyle} value={from} max={to} onChange={(event) => event.target.value && setFrom(event.target.value)} />
          </Field>
          <Field label="To">
            <input type="date" className={inputStyle} value={to} min={from} max={today()} onChange={(event) => event.target.value && setTo(event.target.value)} />
          </Field>
          <Field label="Find an order, a name or a number">
            <input className={inputStyle} value={search} onChange={(event) => setSearch(event.target.value)} />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-ironman-navy">
            Cash <strong>{formatBdt(sum('cash'))}</strong>, bKash <strong>{formatBdt(sum('bkash'))}</strong>
            <span className="text-sm text-gray-600"> (only numbers that were found)</span>
          </p>
          <button type="button" className={`${plainButton} inline-flex items-center gap-2`} disabled={shown.length === 0} onClick={() => saveFile(asCsv(shown), `ironman-payments-${from}-${to}.csv`)}>
            <Download className="h-4 w-4" aria-hidden />
            Save as CSV
          </button>
        </div>
        {shown.length === 0 ? <p className="mt-4 text-gray-600">No payments on these days.</p> : null}
        <ul className="mt-2 divide-y divide-ironman-navy-100">
          {shown.map((payment) => (
            <li key={payment.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3">
              <div className="text-sm text-gray-700">
                <p className="text-base font-semibold text-ironman-navy">
                  {formatBdt(payment.amount)} {payment.method === 'cash' ? 'in cash' : `with bKash, ${payment.transactionId}`}
                </p>
                <p>
                  <OrderLink payment={payment} />, {payment.customer}. {momentText(payment.collectedAt)}, from {payment.paidBy}, taken by {payment.collectedBy}
                  {payment.checkedBy ? `, checked by ${payment.checkedBy}` : ''}
                  {payment.cashIsWith ? `. Now ${payment.cashIsWith}` : ''}
                </p>
                {payment.note ? <p>“{payment.note}”</p> : null}
              </div>
              <PaymentBadge state={payment.state} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function OrderLink({ payment }: { payment: PaymentResponse }) {
  return (
    <Link href={`/admin/orders/${payment.orderId}`} className="font-semibold text-ironman-red">
      {payment.orderNumber}
    </Link>
  )
}

const nameOf = (payment: PaymentResponse) => (payment.method === 'cash' ? 'Cash' : payment.transactionId ?? 'bKash')

/** The accounts admin has the app of bKash open next to it. */
function ToCheck({ payments, onChecked }: { payments: PaymentResponse[]; onChecked: () => Promise<void> }) {
  const [asking, setAsking] = useState<{ payment: PaymentResponse; about: 'amount' | 'not-found' } | null>(null)
  const [amount, setAmount] = useState('')
  const { busy, run } = useAction()

  function save(payment: PaymentResponse, how: 'verify' | 'not-found', other: number | null = null) {
    void run(
      async () => {
        try {
          await apiFetch(`/payments/${payment.id}/${how}`, { method: 'PUT', body: how === 'verify' ? { amount: other } : null })
        } finally {
          setAsking(null)
          await onChecked()
        }
      },
      payment.method === 'cash' ? 'Saved' : how === 'verify' ? `${payment.transactionId} is received. ${payment.customer} knows it.` : `${payment.orderNumber} is due again`
    )
  }

  return (
    <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft" aria-label="Payments to check">
      <h2 className="text-lg font-bold text-ironman-navy">Payments to check{payments.length ? `, ${payments.length}` : ''}</h2>
      {payments.length === 0 ? (
        <p className="mt-2 text-gray-600">Everything is checked.</p>
      ) : (
        <p className="text-sm text-gray-600">
          Look up each number in the list of bKash. The number and the amount have to be the same.
          {payments.some((payment) => payment.method === 'cash') ? ' Cash stands here if a phone without internet reported it for a step that did not fit: ask the delivery man whether he has it.' : ''}
        </p>
      )}
      <ul className="mt-2 divide-y divide-ironman-navy-100">
        {payments.map((payment) => (
          <li key={payment.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div>
              <p className="text-xl font-bold text-ironman-navy">
                {nameOf(payment)} <span className="whitespace-nowrap">{formatBdt(payment.amount)}</span>
              </p>
              <p className="text-sm text-gray-700">
                <OrderLink payment={payment} />, {payment.customer}
                {payment.payerPhone ? `, sent from ${localPhone(payment.payerPhone)}` : ''}. {momentText(payment.collectedAt)}, typed by {payment.collectedBy}
              </p>
              {payment.method === 'cash' ? <p className="text-sm font-semibold text-ironman-navy">{payment.note}</p> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} className={mainButton} aria-label={`Found: ${nameOf(payment)}`} onClick={() => save(payment, 'verify')}>
                {payment.method === 'cash' ? 'The cash is there' : 'Found'}
              </button>
              {payment.method === 'bkash' ? (
                <button type="button" disabled={busy} className={plainButton} aria-label={`Another amount: ${payment.transactionId}`} onClick={() => (setAmount(''), setAsking({ payment, about: 'amount' }))}>
                  Another amount
                </button>
              ) : null}
              <button type="button" disabled={busy} className={plainButton} aria-label={`Not found: ${nameOf(payment)}`} onClick={() => setAsking({ payment, about: 'not-found' })}>
                {payment.method === 'cash' ? 'There was no cash' : 'Not found'}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {asking ? (
        <Dialog
          title={nameOf(asking.payment)}
          save={busy ? 'Saving…' : asking.about === 'amount' ? 'Found with this amount' : 'It is not there'}
          busy={busy}
          onSubmit={(event: FormEvent) => {
            event.preventDefault()
            save(asking.payment, asking.about === 'amount' ? 'verify' : 'not-found', Number(amount))
          }}
          onClose={() => setAsking(null)}
        >
          {asking.about === 'amount' ? (
            <>
              <p className="text-sm text-gray-700">{formatBdt(asking.payment.amount)} were typed. The old entry stays in the list, struck out with your name.</p>
              <Field label="Amount that bKash shows">
                <input className={inputStyle} type="number" required min={1} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
              </Field>
            </>
          ) : asking.payment.method === 'cash' ? (
            <p className="text-gray-700">
              The {formatBdt(asking.payment.amount)} of {asking.payment.orderNumber} are struck out with your name, and they stay in the list. Nobody gets a message.
            </p>
          ) : (
            <p className="text-gray-700">
              {formatBdt(asking.payment.amount)} of {asking.payment.orderNumber} are due again. {asking.payment.customer} gets a message, and the operations admin calls.
            </p>
          )}
        </Dialog>
      ) : null}
    </section>
  )
}

/** For Excel. A text that begins like a formula gets a quote in front, so that nothing a customer typed is calculated. */
function asCsv(payments: PaymentResponse[]) {
  const cell = (value: string | number | null) => {
    const text = String(value ?? '')
    return `"${(typeof value === 'string' && /^[=+\-@\t]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`
  }
  const head = ['Time', 'Order', 'Customer', 'How', 'Amount', 'State', 'bKash number', 'Paid by', 'Taken by', 'Checked by', 'Note']
  const rows = payments.map((one) => [momentText(one.collectedAt), one.orderNumber, one.customer, one.method, one.amount, one.state, one.transactionId, one.paidBy, one.collectedBy, one.checkedBy, one.note])
  return new Blob(['\ufeff' + [head, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
}
