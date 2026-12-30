'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Download } from 'lucide-react'
import { useLocale } from 'next-intl'
import { CorrectPayment, SureAboutOther } from '@/components/money/correct-payment'
import { DateInput } from '@/components/ui/date-input'
import { Dialog, Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { AmountInput } from '@/components/ui/amount-input'
import { LoadError } from '@/components/ui/load-error'
import { ShownOrder } from '@/components/ui/shown-order'
import { TableSkeleton } from '@/components/ui/skeleton'
import { PaymentBadge, paymentState } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { dayAndClock, momentText, today } from '@/lib/days'
import { officeOrderPage } from '@/lib/menu'
import { saveFile } from '@/lib/phone'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt, localPhone } from '@/lib/utils'
import { say } from '@/lib/words/words'
import type { PaymentResponse, PaymentsResponse } from '@/types'

/** First the bKash numbers that wait, then everything that came in. */
export function AdminPayments() {
  const [from, setFrom] = useState(today())
  const [to, setTo] = useState(today())
  const [data, setData] = useState<PaymentsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const language = useLocale()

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

  if (!data) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={6} />

  return (
    <div className="space-y-6">
      <ShownOrder list={data} />
      <ToCheck payments={data.toCheck} refused={data.refused} onChecked={load} />

      <section className="card p-5 sm:p-6" aria-label="All payments">
        <h2 className="heading">Payments received</h2>
        <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(9rem,100%),1fr))] gap-3 sm:grid-cols-[auto_auto_1fr]">
          <Field label="From">
            <DateInput className="mt-1.5" value={from} max={to} onChange={(event) => event.target.value && setFrom(event.target.value)} />
          </Field>
          <Field label="Until">
            <DateInput className="mt-1.5" value={to} min={from} max={today()} onChange={(event) => event.target.value && setTo(event.target.value)} />
          </Field>
          <Field label="Search by order, name or number" className="col-span-full sm:col-auto">
            <input className={inputStyle} value={search} onChange={(event) => setSearch(event.target.value)} />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-ironman-navy">
            Cash <strong>{formatBdt(sum('cash'))}</strong>, bKash <strong>{formatBdt(sum('bkash'))}</strong>
            <span className="text-sm text-muted"> (verified transactions only)</span>
          </p>
          <button type="button" className={plainButton} disabled={shown.length === 0} onClick={() => saveFile(asCsv(shown, language), `ironman-payments-${from}-${to}.csv`)}>
            <Download className="h-4 w-4" aria-hidden />
            Save as CSV
          </button>
        </div>
        {shown.length === 0 ? <p className="mt-4 text-muted">No payments for these dates.</p> : null}
        <ul className="lines mt-2">
          {shown.map((payment) => (
            <li key={payment.id} data-order={payment.orderId} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3">
              <div className="min-w-0 flex-1 basis-64 text-sm text-muted">
                <p className="text-base font-bold">
                  {formatBdt(payment.amount)} {payment.method === 'cash' ? 'in cash' : `with bKash, ${payment.transactionId}`}
                </p>
                <p>
                  <OrderLink payment={payment} />, {payment.customer}. {momentText(payment.collectedAt)}, from {payment.paidBy}{payment.collectedBy === payment.paidBy ? '' : `, taken by ${payment.collectedBy}`}
                  {payment.checkedBy ? `, checked by ${payment.checkedBy}` : ''}
                  {payment.cashIsWith ? `. Now ${payment.cashIsWith}` : ''}
                </p>
                {payment.note ? <p>“{payment.note}”</p> : null}
                {payment.struckBy && payment.struckAt ? <p>{`Struck out by ${payment.struckBy}, ${momentText(payment.struckAt)}`}</p> : null}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <PaymentBadge payment={payment} />
                <CorrectPayment payment={payment} onDone={load} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function OrderLink({ payment }: { payment: PaymentResponse }) {
  return (
    <Link href={officeOrderPage(payment.orderId)} className="link">
      {payment.orderNumber}
    </Link>
  )
}

const nameOf = (payment: PaymentResponse) => (payment.method === 'cash' ? 'Cash' : payment.transactionId ?? 'bKash')

/** The accounts admin has the app of bKash open next to it. */
function ToCheck({ payments, refused, onChecked }: { payments: PaymentResponse[]; refused: PaymentsResponse['refused']; onChecked: () => Promise<void> }) {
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
      payment.method === 'cash' ? 'Saved' : how === 'verify' ? `${payment.transactionId} has been received and ${payment.customer} has been notified.` : `${payment.orderNumber} is due again`
    )
  }

  return (
    <section className="card p-5 sm:p-6" aria-label="Payments to verify">
      <h2 className="heading">Payments to verify{payments.length ? `, ${payments.length}` : ''}</h2>
      {payments.length === 0 ? (
        <p className="mt-2 text-muted">All payments are verified.</p>
      ) : (
        <p className="text-sm text-muted">
          Look up each number in the list of bKash. The number and the amount have to be the same.
          {payments.some((payment) => payment.method === 'cash') ? ' Cash appears here when a phone reported it while offline and the entry did not match the order. Please ask the delivery man whether he has it.' : ''}
        </p>
      )}
      <ul className="lines mt-2">
        {payments.map((payment) => (
          <li key={payment.id} data-order={payment.orderId} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0 [overflow-wrap:anywhere] max-w-full">
              <p className="text-xl font-bold">
                {nameOf(payment)} <span className="whitespace-nowrap">{formatBdt(payment.amount)}</span>
              </p>
              <p className="text-sm text-muted">
                <OrderLink payment={payment} />, {payment.customer}
                {payment.payerPhone ? `, sent from ${localPhone(payment.payerPhone)}` : ''}. {momentText(payment.collectedAt)}, typed by {payment.collectedBy}
              </p>
              {payment.method === 'cash' ? <p className="text-sm font-bold">{payment.note}</p> : null}
              {refused
                .filter((one) => one.transactionId === payment.transactionId)
                .map((one) => (
                  <p key={one.at} className="text-sm font-bold text-warn">
                    {one.by} did not find this number before: {one.orderNumber}, {momentText(one.at)}. Please look twice.
                  </p>
                ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={busy} className={mainButton} aria-label={`${payment.method === 'cash' ? 'The cash is there' : 'Found'}: ${nameOf(payment)}`} onClick={() => save(payment, 'verify')}>
                {payment.method === 'cash' ? 'The cash is there' : 'Found'}
              </button>
              {payment.method === 'bkash' ? (
                <button type="button" disabled={busy} className={plainButton} aria-label={`Another amount: ${payment.transactionId}`} onClick={() => (setAmount(''), setAsking({ payment, about: 'amount' }))}>
                  Another amount
                </button>
              ) : null}
              <button type="button" disabled={busy} className={plainButton} aria-label={`${payment.method === 'cash' ? 'There was no cash' : 'Not found'}: ${nameOf(payment)}`} onClick={() => setAsking({ payment, about: 'not-found' })}>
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
              <p className="text-sm text-muted">{formatBdt(asking.payment.amount)} was entered. The old entry stays in the list, struck out under your name.</p>
              <Field label="Amount that bKash shows">
                <AmountInput className={inputStyle} min={1} value={amount} onChange={(event) => setAmount(event.target.value)} />
              </Field>
              <SureAboutOther typed={amount} before={asking.payment.amount} />
            </>
          ) : asking.payment.method === 'cash' ? (
            <p>
              The {formatBdt(asking.payment.amount)} from {asking.payment.orderNumber} will be struck out under your name and stay in the list. No message is sent.
            </p>
          ) : (
            <p>
              {formatBdt(asking.payment.amount)} from {asking.payment.orderNumber} will be due again. {asking.payment.customer} receives a message, and the operations admin will call.
            </p>
          )}
        </Dialog>
      ) : null}
    </section>
  )
}

/** For Excel. A text that begins like a formula gets a quote in front, so that nothing a customer typed is calculated. */
function asCsv(payments: PaymentResponse[], language: string) {
  const cell = (value: string | number | null) => {
    const text = String(value ?? '')
    return `"${(typeof value === 'string' && /^[=+\-@\t]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`
  }
  // Only what counts stands in "Counts", so that its sum is the sum of the page
  const head = ['Time', 'Order', 'Customer', 'How', 'Amount', 'Counts', 'State', 'TrxID', 'Paid by', 'Taken by', 'Checked by', 'Where the cash is now', 'Note'].map((word) => say(word, language))
  const rows = payments.map((one) => [dayAndClock(one.collectedAt), one.orderNumber, one.customer, say(one.method === 'cash' ? 'Cash' : 'bKash', language), one.amount, one.state === 'received' ? one.amount : 0, say(paymentState(one).label, language), one.transactionId, one.paidBy, one.collectedBy === one.paidBy ? '' : one.collectedBy, one.checkedBy, one.cashIsWith ? say(one.cashIsWith, language) : '', one.note])
  return new Blob(['\ufeff' + [head, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
}
