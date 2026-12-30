'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { GiveBack } from '@/components/money/give-back'
import { mainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { ShownOrder } from '@/components/ui/shown-order'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { dayText, momentText } from '@/lib/days'
import { officeOrderPage } from '@/lib/menu'
import { creditStates } from '@/lib/money'
import { useRefresh } from '@/lib/use-refresh'
import { cn, formatBdt, localPhone, personName } from '@/lib/utils'
import type { RefundsResponse, ToGiveBack, ToPay } from '@/types/money'

const card = 'card p-5 sm:p-6'

/** Who has paid too much, what went back, and the credits of the last weeks. */
export function AdminRefunds() {
  const [data, setData] = useState<RefundsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<ToGiveBack | null>(null)
  const [paying, setPaying] = useState<ToPay | null>(null)

  const load = useCallback(async () => {
    try {
      setData(await apiFetch<RefundsResponse>('/admin/refunds'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The refunds could not be loaded.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 60, !open && !paying)

  if (!data) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={6} />
  /** The money for a piece and the price of its work stand in two lists, and the customer gets both. */
  const alsoToPay = (order: string) => data.toPay.filter((one) => one.orderId === order).reduce((sum, one) => sum + one.amount, 0)
  const alsoBack = (order: string) => data.toGiveBack.find((one) => one.orderId === order)?.amount ?? 0

  return (
    <div className="space-y-6">
      <ShownOrder list={data} />
      <section className={card} aria-label="Refunds due">
        <h2 className="heading">Refunds due{data.toGiveBack.length ? `, ${data.toGiveBack.length}` : ''}</h2>
        <p className="text-sm text-muted">{data.toGiveBack.length ? 'These customers have paid more than they have to, for example because something was cancelled or a claim made the order cheaper. They were promised a refund within 5 working days.' : 'No refunds are due.'}</p>
        <ul className="lines mt-2">
          {data.toGiveBack.map((one) => (
            <li key={one.orderId} data-order={one.orderId} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 text-sm text-muted [overflow-wrap:anywhere]">
                <p className="text-xl font-bold">{formatBdt(one.amount)}</p>
                <p>
                  <OrderLink id={one.orderId} number={one.orderNumber} />, {personName(one.customer)}
                  {one.phone ? `, ${localPhone(one.phone)}` : ''}. {one.cancelled ? 'The order was cancelled.' : ''} {one.bkash ? `Paid with bKash from ${localPhone(one.bkash)}.` : ''}
                </p>
                {one.cancelled ? null : (
                  <p>
                    {one.claim ? <span>{`We pay for a piece, so its work costs nothing: ${one.claim}.`} </span> : null}
                    <span>{`The order costs ${formatBdt(one.cost)} now, and ${formatBdt(one.paid)} is paid.`}</span>
                  </p>
                )}
                {alsoToPay(one.orderId) ? <p className="font-bold">{`${formatBdt(alsoToPay(one.orderId))} more go to this customer, see “Lost and damaged items”.`}</p> : null}
              </div>
              <button type="button" className={mainButton} aria-label={`Refund: ${one.orderNumber}`} onClick={() => setOpen(one)}>
                Refund
              </button>
            </li>
          ))}
        </ul>
      </section>

      {data.toPay.length ? (
        <section className={card} aria-label="Lost and damaged items">
          <h2 className="heading">Lost and damaged items, {data.toPay.length}</h2>
          <p className="text-sm text-muted">The owner has approved these amounts. The customers were promised payment within 5 working days.</p>
          <ul className="lines mt-2">
            {data.toPay.map((one) => (
              <li key={one.issueId} data-order={one.orderId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0 text-sm text-muted [overflow-wrap:anywhere]">
                  <p className="text-xl font-bold">{formatBdt(one.amount)}</p>
                  <p>
                    {one.piece}, <OrderLink id={one.orderId} number={one.orderNumber} />, {personName(one.customer)}, {localPhone(one.phone)}. {one.bkash ? `Paid with bKash from ${localPhone(one.bkash)}.` : ''}
                  </p>
                  {alsoBack(one.orderId) ? <p className="font-bold">{`${formatBdt(alsoBack(one.orderId))} more go to this customer, see “Refunds due”.`}</p> : null}
                </div>
                <button type="button" className={mainButton} aria-label={`Pay it: ${one.piece}, ${one.orderNumber}`} onClick={() => setPaying(one)}>
                  Pay it
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={card} aria-label="Given back">
        <h2 className="heading">Refunded in the last 60 days</h2>
        {data.refunds.length === 0 ? <p className="mt-2">Nothing.</p> : null}
        <ul className="lines mt-2 text-sm text-muted">
          {data.refunds.map((one) => (
            <li key={one.id} data-order={one.orderId} className="py-2 [overflow-wrap:anywhere]">
              <p className={cn('font-bold text-ironman-navy', one.struck && 'line-through')}>
                {formatBdt(one.amount)} {one.method === 'bkash' ? `with bKash, ${one.proof}` : `in cash, signed by ${one.proof}`}
              </p>
              <p>
                <OrderLink id={one.orderId} number={one.orderNumber} />, {personName(one.customer)}. {momentText(one.at)}, {one.paidBy}: “{one.reason}”
                {one.struck ? `. Does not count: “${one.struck}”` : ''}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className={card} aria-label="Credits">
        <h2 className="heading">Credits from the last 60 days</h2>
        <p className="text-sm text-muted">Credits are given on the order page and deducted automatically from the next order.</p>
        <ul className="lines mt-2 text-sm text-muted">
          {data.credits.map((one) => (
            <li key={one.id} data-order={one.fromOrderId} className="flex flex-wrap items-start justify-between gap-3 py-2">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="font-bold">
                  {formatBdt(one.amount)}, {personName(one.customer)}
                </p>
                <p>
                  “{one.reason}”, given by {one.givenBy}, {momentText(one.givenAt)}
                  {one.fromOrderId && one.fromOrder ? (
                    <>
                      , for <OrderLink id={one.fromOrderId} number={one.fromOrder} />
                    </>
                  ) : null}
                  . {one.usedOn ? `Used on ${one.usedOn}.` : one.state === 'open' ? `Until ${dayText(one.expiresOn, false)}.` : one.struck ? `“${one.struck}”` : ''}
                </p>
              </div>
              <Badge label={creditStates[one.state]} tone={one.state === 'open' ? 'green' : 'gray'} />
            </li>
          ))}
          {data.credits.length === 0 ? <li className="py-2">None.</li> : null}
        </ul>
      </section>
      {paying ? <GiveBack orderId={paying.orderId} issueId={paying.issueId} orderNumber={paying.orderNumber} customer={paying.customer} tooMuch={paying.amount} bkash={paying.bkash} phone={paying.phone} reason={`For a lost or damaged piece: ${paying.piece}`} onDone={() => (setPaying(null), void load())} onClose={() => setPaying(null)} /> : null}
      {open ? <GiveBack orderId={open.orderId} orderNumber={open.orderNumber} customer={open.customer} tooMuch={open.amount} bkash={open.bkash} phone={open.phone} reason={open.cancelled ? 'The order was cancelled' : open.claim ? 'The shop pays for this piece, so the work costs nothing' : ''} onDone={() => (setOpen(null), void load())} onClose={() => setOpen(null)} /> : null}
    </div>
  )
}

function OrderLink({ id, number }: { id: string; number: string }) {
  return (
    <Link href={officeOrderPage(id)} className="link">
      {number}
    </Link>
  )
}
