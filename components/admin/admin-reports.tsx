'use client'

import { useEffect, useState } from 'react'
import { DayBars } from '@/components/admin/day-bars'
import { plainButton } from '@/components/ui/form'
import { MetricCard } from '@/components/ui/metric-card'
import { LoadError } from '@/components/ui/load-error'
import { DashboardSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { addDays, today } from '@/lib/days'
import { cn, formatBdt } from '@/lib/utils'
import type { ReportSummaryResponse } from '@/types'

const spans: [number, string][] = [
  [7, 'Last 7 days'],
  [30, 'Last 30 days'],
  [90, 'Last 90 days'],
  [365, 'Last year']
]

const card = 'card p-5 sm:p-6'

export function AdminReports() {
  const [span, setSpan] = useState(30)
  const [data, setData] = useState<ReportSummaryResponse | null>(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [asked, setAsked] = useState(0)
  const reload = () => setAsked((times) => times + 1)

  useEffect(() => {
    let old = false
    setBusy(true)
    apiFetch<ReportSummaryResponse>(`/admin/reports/summary?window=${span}`)
      .then((next) => {
        if (old) return
        setData(next)
        setError(null)
      })
      .catch((err) => !old && setError(err instanceof Error ? err.message : 'The report could not be loaded.'))
      .finally(() => !old && setBusy(false))
    return () => {
      old = true
    }
  }, [span, asked])

  // Money is null for those who may not see it
  const seesMoney = data?.netRevenue != null
  const since = data ? addDays(today(), 1 - data.windowDays) : ''
  const finished = data ? data.deliveredCount + data.failedCount : 0

  return (
    <>
      <div className="mb-6 flex flex-wrap gap-3">
        {spans.map(([days, name]) => (
          <button key={days} type="button" aria-pressed={span === days} onClick={() => setSpan(days)} className={plainButton}>
            {name}
          </button>
        ))}
      </div>
      {error ? <LoadError text={error} onRetry={reload} className="mb-4" /> : null}
      {!data && !error ? <DashboardSkeleton /> : null}
      {data ? (
        // The old numbers stay until the new ones are there, so the page does not jump
        <div className={cn('space-y-6 transition-opacity', busy && 'opacity-50')} aria-busy={busy}>
          <div className={cn('grid grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-4 sm:grid-cols-2', seesMoney ? 'lg:grid-cols-4' : 'lg:grid-cols-3')}>
            <MetricCard label="Orders" value={String(data.orderCount)} icon="ListChecks" href={`/admin/orders?from=${since}`} />
            <MetricCard label={finished > data.deliveredCount ? 'Finished orders that were brought back. The others were cancelled' : 'Finished orders that were brought back'} value={finished ? `${data.deliveredCount} / ${finished}` : '–'} icon="Truck" />
            <MetricCard label="Cancelled orders" value={String(data.failedCount)} icon="TriangleAlert" href={`/admin/orders?status=cancelled&from=${since}`} />
            {seesMoney ? <MetricCard label="Average order value, as booked" value={formatBdt(Math.round(data.averageOrderValue ?? 0))} icon="Shirt" /> : null}
          </div>

          <div className={cn('grid gap-6', seesMoney && 'lg:grid-cols-[1.4fr_1fr]')}>
            <section className={cn(card, 'space-y-8')} aria-label="Daily trend">
              <DayBars title="Orders per day" days={data.daily.map((one) => ({ day: one.date, value: one.orders }))} text={(value) => (value === 1 ? '1 order' : `${value} orders`)} />
              {seesMoney ? <DayBars title="Payments per day" days={data.daily.map((one) => ({ day: one.date, value: one.revenue ?? 0 }))} text={formatBdt} /> : null}
            </section>
            {seesMoney ? <MoneySum data={data} /> : null}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className={card} aria-label="Top services">
              <h2 className="heading">Top services</h2>
              <Ranks rows={data.topServices.map((one) => [one.name, one.quantity === 1 ? '1 piece' : `${one.quantity} pieces`])} />
            </section>
            {seesMoney ? (
              <section className={card} aria-label="Cash collected by">
                <h2 className="heading">Cash collected by</h2>
                <Ranks rows={data.topCollectors.map((one) => [one.name, formatBdt(one.total)])} />
              </section>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  )
}

/** From what the customers have paid down to what is left. */
function MoneySum({ data }: { data: ReportSummaryResponse }) {
  const [paid, refunded, spent, wages] = [data.grossRevenue, data.refundedAmount, data.spent, data.wages].map((amount) => amount ?? 0)
  return (
    <section className={card} aria-label="Money">
      <h2 className="heading">Money</h2>
      <dl className="mt-2">
        <Sum label="Paid by customers" amount={paid} />
        <Sum label="Refunded" amount={-refunded} />
        <Sum label="Paid, less refunds" amount={data.netRevenue ?? 0} strong />
        <Sum label="Expenses" amount={-spent} />
        <Sum label="Wages and overtime" amount={-wages} />
        <Sum label="Left after wages" amount={(data.netRevenue ?? 0) - spent - wages} strong />
      </dl>
      <p className="text-sm text-muted">Rent and electricity only count when they are written down as expenses. Without them, this is not the profit yet.</p>
      {data.missingCash ? <p className="note-warn mt-4 text-sm">{`${formatBdt(data.missingCash)} in cash were not in the envelopes. They stay in these totals until the difference is cleared.`}</p> : null}
      {data.notChecked ? <p className="note-warn mt-4 text-sm">{formatBdt(data.notChecked)} paid by bKash has not been verified yet and is not included in these totals.</p> : null}
    </section>
  )
}

function Sum({ label, amount, strong = false }: { label: string; amount: number; strong?: boolean }) {
  return (
    <div className={cn('flex items-baseline justify-between gap-4 py-2', strong && 'mb-2 border-t border-edge font-bold')}>
      <dt className={strong ? undefined : 'text-muted'}>{label}</dt>
      <dd className={cn('tabular-nums', strong && 'text-xl')}>{formatBdt(amount)}</dd>
    </div>
  )
}

function Ranks({ rows }: { rows: [string, string][] }) {
  if (!rows.length) return <p className="mt-2 text-muted">No data for this period</p>
  return (
    <ol className="lines mt-1">
      {rows.map(([name, amount], index) => (
        <li key={index} className="flex items-baseline justify-between gap-4 py-2.5">
          <span className="font-bold">{name}</span>
          <span className="flex-none text-muted">{amount}</span>
        </li>
      ))}
    </ol>
  )
}
