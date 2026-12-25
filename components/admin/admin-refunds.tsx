'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { GiveBack } from '@/components/money/give-back'
import { mainButton } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { dayText, momentText } from '@/lib/days'
import { creditStates } from '@/lib/money'
import { useRefresh } from '@/lib/use-refresh'
import { cn, formatBdt, localPhone } from '@/lib/utils'
import type { RefundsResponse, ToGiveBack, ToPay } from '@/types/money'

const card = 'rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft'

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

  if (!data) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={6} />

  return (
    <div className="space-y-6">
      <section className={card} aria-label="To give back">
        <h2 className="text-lg font-bold text-ironman-navy">To give back{data.toGiveBack.length ? `, ${data.toGiveBack.length}` : ''}</h2>
        <p className="text-sm text-gray-600">{data.toGiveBack.length ? 'These customers have paid more than their order costs. They were told: within 5 working days.' : 'Nobody has paid too much.'}</p>
        <ul className="mt-2 divide-y divide-ironman-navy-100">
          {data.toGiveBack.map((one) => (
            <li key={one.orderId} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="text-sm text-gray-700">
                <p className="text-xl font-bold text-ironman-navy">{formatBdt(one.amount)}</p>
                <p>
                  <OrderLink id={one.orderId} number={one.orderNumber} />, {one.customer}
                  {one.phone ? `, ${localPhone(one.phone)}` : ''}. {one.cancelled ? 'The order was cancelled.' : ''} {one.bkash ? `Paid with bKash from ${localPhone(one.bkash)}.` : ''}
                </p>
              </div>
              <button type="button" className={mainButton} aria-label={`Give back for ${one.orderNumber}`} onClick={() => setOpen(one)}>
                Give it back
              </button>
            </li>
          ))}
        </ul>
      </section>

      {data.toPay.length ? (
        <section className={card} aria-label="Lost and damaged pieces">
          <h2 className="text-lg font-bold text-ironman-navy">Lost and damaged pieces, {data.toPay.length}</h2>
          <p className="text-sm text-gray-600">The owner has decided these amounts. The customers were told: within 5 working days.</p>
          <ul className="mt-2 divide-y divide-ironman-navy-100">
            {data.toPay.map((one) => (
              <li key={one.issueId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="text-sm text-gray-700">
                  <p className="text-xl font-bold text-ironman-navy">{formatBdt(one.amount)}</p>
                  <p>
                    {one.piece}, <OrderLink id={one.orderId} number={one.orderNumber} />, {one.customer}, {localPhone(one.phone)}. {one.bkash ? `Paid with bKash from ${localPhone(one.bkash)}.` : ''}
                  </p>
                </div>
                <button type="button" className={mainButton} aria-label={`Pay for ${one.piece}, ${one.orderNumber}`} onClick={() => setPaying(one)}>
                  Pay it
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={card} aria-label="Given back">
        <h2 className="text-lg font-bold text-ironman-navy">Given back in the last 60 days</h2>
        {data.refunds.length === 0 ? <p className="mt-2 text-gray-700">Nothing.</p> : null}
        <ul className="mt-2 divide-y divide-ironman-navy-100 text-sm text-gray-700">
          {data.refunds.map((one) => (
            <li key={one.id} className="py-2">
              <p className={cn('font-semibold text-ironman-navy', one.struck && 'line-through')}>
                {formatBdt(one.amount)} {one.method === 'bkash' ? `with bKash, ${one.proof}` : `in cash, signed by ${one.proof}`}
              </p>
              <p>
                <OrderLink id={one.orderId} number={one.orderNumber} />, {one.customer}. {momentText(one.at)}, {one.paidBy}: “{one.reason}”
                {one.struck ? `. Does not count: “${one.struck}”` : ''}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className={card} aria-label="Credits">
        <h2 className="text-lg font-bold text-ironman-navy">Credits of the last 60 days</h2>
        <p className="text-sm text-gray-600">A credit is given on the page of the order. It is taken off the next order by itself.</p>
        <ul className="mt-2 divide-y divide-ironman-navy-100 text-sm text-gray-700">
          {data.credits.map((one) => (
            <li key={one.id} className="flex flex-wrap items-start justify-between gap-3 py-2">
              <div>
                <p className="font-semibold text-ironman-navy">
                  {formatBdt(one.amount)}, {one.customer}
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
      {open ? <GiveBack orderId={open.orderId} orderNumber={open.orderNumber} customer={open.customer} tooMuch={open.amount} bkash={open.bkash} phone={open.phone} reason={open.cancelled ? 'The order was cancelled' : ''} onDone={() => (setOpen(null), void load())} onClose={() => setOpen(null)} /> : null}
    </div>
  )
}

function OrderLink({ id, number }: { id: string; number: string }) {
  return (
    <Link href={`/admin/orders/${id}`} className="font-semibold text-ironman-red">
      {number}
    </Link>
  )
}
