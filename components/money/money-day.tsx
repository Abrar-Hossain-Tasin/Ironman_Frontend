'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocale } from 'next-intl'
import { AskAboutEnvelope } from '@/components/claims/ask-about-envelope'
import { EnvelopeCard } from '@/components/money/envelope-card'
import { Places } from '@/components/money/places'
import { plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { addDays, dayText, today } from '@/lib/days'
import { isPeriod } from '@/lib/money'
import { inLanguage } from '@/lib/shop'
import { useRefresh } from '@/lib/use-refresh'
import { cn, formatBdt, personName } from '@/lib/utils'
import type { MoneyDayResponse } from '@/types/money'

const card = 'card p-5 sm:p-6'
const dueNames = { brought: 'Brought back, not paid', later: 'May pay later', in_work: 'Clothes still in our care' }

/** The day on one screen: taken in, spent, what is left, and where every taka is. Red comes first. */
export function MoneyDay() {
  const language = useLocale()
  const [day, setDay] = useState(today)
  const [money, setMoney] = useState<MoneyDayResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const wanted = useRef(day)
  const load = useCallback(async () => {
    wanted.current = day
    try {
      const next = await apiFetch<MoneyDayResponse>(`/admin/money?day=${day}`)
      // Two quick taps: the answer for the day before the last one can come later
      if (wanted.current !== day) return
      setMoney(next)
      setError(null)
    } catch (err) {
      if (wanted.current !== day) return
      setError(err instanceof Error ? err.message : 'The money could not be loaded.')
    }
  }, [day])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30)

  if (!money) return error ? <LoadError text={error} onRetry={load} /> : <DetailSkeleton />

  /** Without a taka there is nothing to close. */
  const isEmpty = !money.closed && !money.cash && !money.bkash && !money.spent && !money.refunds && !money.wages && !money.envelopes.length
  const red = money.envelopes.filter((envelope) => envelope.red)
  const lost = money.men.reduce((all, man) => all + Math.max(0, man.before), 0)
  const due = money.due.reduce((all, one) => all + one.amount, 0)
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:flex-wrap">
        <button type="button" className={plainButton} onClick={() => setDay(addDays(money.day, -1))}>
          Day before
        </button>
        <p className="heading text-center sm:min-w-28">{dayText(money.day)}</p>
        <button type="button" className={plainButton} disabled={money.day >= today()} onClick={() => setDay(addDays(money.day, 1))}>
          Day after
        </button>
        <span className="col-span-3">
          <Badge label={money.closed ? 'Closed and verified' : isEmpty ? 'Nothing to close on this day' : 'Day not closed yet'} tone={money.closed ? 'green' : isEmpty ? 'gray' : 'yellow'} />
        </span>
      </div>
      {error && day !== money.day ? <LoadError text={`${dayText(day)} could not be loaded. These are still the figures of ${dayText(money.day)}.`} onRetry={load} /> : error ? <p className="note-bad font-bold">You are offline. These figures may be out of date.</p> : null}

      {/* First of all: the sums below still contain it */}
      {lost > 0 ? <p className="note-bad font-bold">{`${formatBdt(lost)} in cash did not come with the envelopes and is not cleared yet. It is still in the sums of its day.`}</p> : null}
      {red.length ? (
        <section aria-label="Differences">
          <ul className="space-y-3">
            {red.map((envelope) => (
              <EnvelopeCard key={envelope.id} envelope={envelope} title={envelope.man}>
                {envelope.answer ? null : <p className="mt-1 text-sm text-muted">{envelope.man} has not added an explanation yet.</p>}
                <AskAboutEnvelope envelope={envelope} />
              </EnvelopeCard>
            ))}
          </ul>
        </section>
      ) : null}
      {money.openDays.length ? (
        <p className="note-warn font-bold">
          Not closed yet: {money.openDays.map((one) => dayText(one, false)).join(', ')}.{' '}
          <Link href="/admin/cash" className="link">
            Open the cash page
          </Link>
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={card} aria-label="Daily summary">
          <dl className="space-y-1">
            <Line label="Cash received" amount={money.cash} />
            <Line label="bKash received" amount={money.bkash} />
            {money.notChecked > 0 ? <p className="text-sm text-warn">{formatBdt(money.notChecked)} of the bKash amount has not been verified yet.</p> : null}
            <Line label="Refunded to customers" amount={-money.refunds} />
            <Line label="Expenses without wages" amount={-money.spent} />
            <div className="flex flex-wrap justify-between gap-x-3 border-t border-line pt-2 text-xl font-bold">
              <dt className="min-w-0 flex-1 basis-32">{money.notChecked ? 'Balance, with the bKash that is not verified' : 'Balance'}</dt>
              <dd className="ml-auto whitespace-nowrap">{formatBdt(money.left)}</dd>
            </div>
            {/* The way to the figure of the reports, or the two seem to contradict each other */}
            {money.notChecked ? <Line label="bKash not verified yet" amount={-money.notChecked} /> : null}
            <Line label="Wages and overtime" amount={-money.wages} />
            <div className="flex flex-wrap justify-between gap-x-3 border-t border-line pt-2 text-xl font-bold">
              <dt className="min-w-0 flex-1 basis-32">Left after wages</dt>
              <dd className="ml-auto whitespace-nowrap">{formatBdt(money.left - money.notChecked - money.wages)}</dd>
            </div>
          </dl>
          <p className="mt-1 text-sm text-muted">This is how the reports count this day. Rent and electricity only count when they are written down as expenses. Without them, this is not the profit yet.</p>
          {money.expenses.length ? (
            <ul className="lines mt-3 text-sm text-muted">
              {money.expenses.map((one) => (
                <li key={one.id} className={cn('flex flex-wrap justify-between gap-x-3 py-2', one.struck && 'line-through')}>
                  <span>
                    <span translate="no">{inLanguage(language, one.kindName, one.kindNameBn)}</span>: {isPeriod(one.description) ? <span>{one.description}</span> : <span translate="no">{one.description}</span>}, <span translate="no">{one.takenBy}</span>
                  </span>
                  <strong className="whitespace-nowrap">{formatBdt(one.amount)}</strong>
                </li>
              ))}
            </ul>
          ) : null}
          {money.refundList.filter((one) => !one.struck).map((one) => (
            <p key={one.id} className="mt-1 text-sm text-muted">
              Back to {personName(one.customer)}, {one.orderNumber}: <strong>{formatBdt(one.amount)}</strong>, “{one.reason}”, {one.paidBy}
            </p>
          ))}
          {money.credits.filter((one) => !one.struck).map((one) => (
            <p key={one.id} className="mt-1 text-sm text-muted">
              Credit for {personName(one.customer)}: <strong>{formatBdt(one.amount)}</strong>, “{one.reason}”, {one.givenBy}
            </p>
          ))}
        </section>

        <section className={card} aria-label="Location of the money">
          <h2 className="heading">Where all money is now</h2>
          <Places places={money.places} men={money.men} />
          <h2 className="heading mt-6">Customers will still pay {formatBdt(due)}</h2>
          <ul className="lines mt-2">
            {money.due.map((one) => (
              <li key={one.state} className="flex flex-wrap justify-between gap-x-3 py-2">
                <span>
                  {dueNames[one.state]}, {one.orders === 1 ? '1 order' : `${one.orders} orders`}
                </span>
                <strong className="whitespace-nowrap">{formatBdt(one.amount)}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {money.envelopes.some((envelope) => !envelope.red) ? (
        <section aria-label="Envelopes">
          <h2 className="heading mb-3">Envelopes of this day</h2>
          <ul className="grid gap-3 lg:grid-cols-2">
            {money.envelopes
              .filter((envelope) => !envelope.red)
              .map((envelope) => (
                <EnvelopeCard key={envelope.id} envelope={envelope} title={envelope.man} />
              ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

function Line({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-3">
      <dt>{label}</dt>
      <dd className="whitespace-nowrap font-bold">{formatBdt(amount)}</dd>
    </div>
  )
}
