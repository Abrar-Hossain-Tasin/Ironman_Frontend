'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { AskAboutEnvelope } from '@/components/claims/ask-about-envelope'
import { EnvelopeCard } from '@/components/money/envelope-card'
import { Places } from '@/components/money/places'
import { plainButton } from '@/components/ui/form'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { addDays, dayText, today } from '@/lib/days'
import { expenseNames } from '@/lib/money'
import { isApp } from '@/lib/phone'
import { useRefresh } from '@/lib/use-refresh'
import { cn, formatBdt } from '@/lib/utils'
import type { MoneyDayResponse } from '@/types/money'

const card = 'rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft'
const dueNames = { brought: 'Brought back, not paid', later: 'May pay later', in_work: 'Clothes still with us' }

/** The day on one screen: taken in, spent, what is left, and where every taka is. Red comes first. */
export function MoneyDay() {
  const [day, setDay] = useState(today)
  const [money, setMoney] = useState<MoneyDayResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setMoney(await apiFetch<MoneyDayResponse>(`/admin/money?day=${day}`))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The money could not be loaded.')
    }
  }, [day])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30)

  if (!money) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <DetailSkeleton />

  const red = money.envelopes.filter((envelope) => envelope.red)
  const due = money.due.reduce((all, one) => all + one.amount, 0)
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={plainButton} onClick={() => setDay(addDays(day, -1))}>
          Day before
        </button>
        <p className="min-w-28 text-center text-lg font-bold text-ironman-navy">{dayText(money.day)}</p>
        <button type="button" className={plainButton} disabled={day >= today()} onClick={() => setDay(addDays(day, 1))}>
          Day after
        </button>
        <Badge label={money.closed ? 'Closed and checked' : 'Not checked yet'} tone={money.closed ? 'green' : 'yellow'} />
      </div>
      {error ? <p className="font-semibold text-ironman-red">No internet. These figures are not new.</p> : null}

      {red.length ? (
        <section aria-label="Differences">
          <ul className="space-y-3">
            {red.map((envelope) => (
              <EnvelopeCard key={envelope.id} envelope={envelope} title={envelope.man}>
                {envelope.answer ? null : <p className="mt-1 text-sm text-gray-700">{envelope.man} has not written anything about it yet.</p>}
                <AskAboutEnvelope envelope={envelope} />
              </EnvelopeCard>
            ))}
          </ul>
        </section>
      ) : null}
      {money.openDays.length ? (
        <p className="rounded-lg bg-yellow-50 px-3 py-2 font-semibold text-ironman-navy">
          Not closed yet: {money.openDays.map((one) => dayText(one, false)).join(', ')}.{' '}
          {isApp ? null : (
            <Link href="/admin/cash" className="focus-ring underline">
              Open the cash page
            </Link>
          )}
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={card} aria-label="The day">
          <dl className="space-y-1">
            <Line label="Cash taken in" amount={money.cash} />
            <Line label="bKash taken in" amount={money.bkash} />
            {money.notChecked > 0 ? <p className="text-sm text-yellow-800">{formatBdt(money.notChecked)} of the bKash is not checked yet.</p> : null}
            <Line label="Given back to customers" amount={-money.refunds} />
            <Line label="Spent" amount={-money.spent} />
            <div className="flex justify-between gap-3 border-t border-ironman-navy-100 pt-2 text-xl font-bold text-ironman-navy">
              <dt>Left</dt>
              <dd className="whitespace-nowrap">{formatBdt(money.left)}</dd>
            </div>
          </dl>
          <p className="mt-1 text-sm text-gray-600">{money.wages > 0 ? `Wages of ${formatBdt(money.wages)} were paid on this day. They are not taken off here.` : 'Wages are not taken off here.'} Rent and electricity only count when they are written down. So this is not the profit.</p>
          {money.expenses.length ? (
            <ul className="mt-3 divide-y divide-ironman-navy-100 text-sm text-gray-700">
              {money.expenses.map((one) => (
                <li key={one.id} className={cn('flex justify-between gap-3 py-2', one.struck && 'line-through')}>
                  <span>
                    {expenseNames[one.kind]}: {one.description}, {one.takenBy}
                  </span>
                  <strong className="whitespace-nowrap text-ironman-navy">{formatBdt(one.amount)}</strong>
                </li>
              ))}
            </ul>
          ) : null}
          {money.refundList.filter((one) => !one.struck).map((one) => (
            <p key={one.id} className="mt-1 text-sm text-gray-700">
              Back to {one.customer}, {one.orderNumber}: <strong className="text-ironman-navy">{formatBdt(one.amount)}</strong>, “{one.reason}”, {one.paidBy}
            </p>
          ))}
          {money.credits.filter((one) => !one.struck).map((one) => (
            <p key={one.id} className="mt-1 text-sm text-gray-700">
              Credit for {one.customer}: <strong className="text-ironman-navy">{formatBdt(one.amount)}</strong>, “{one.reason}”, {one.givenBy}
            </p>
          ))}
        </section>

        <section className={card} aria-label="Where the money is">
          <h2 className="font-bold text-ironman-navy">Where all money is now, from every day</h2>
          <Places places={money.places} men={money.men} />
          <h2 className="mt-5 font-bold text-ironman-navy">Customers still owe {formatBdt(due)}</h2>
          <ul className="mt-2 divide-y divide-ironman-navy-100">
            {money.due.map((one) => (
              <li key={one.state} className="flex justify-between gap-3 py-2 text-gray-700">
                <span>
                  {dueNames[one.state]}, {one.orders === 1 ? '1 order' : `${one.orders} orders`}
                </span>
                <strong className="whitespace-nowrap text-ironman-navy">{formatBdt(one.amount)}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {money.envelopes.some((envelope) => !envelope.red) ? (
        <section aria-label="Envelopes">
          <h2 className="mb-2 font-bold text-ironman-navy">Envelopes of this day</h2>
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
    <div className="flex justify-between gap-3">
      <dt className="text-gray-700">{label}</dt>
      <dd className="whitespace-nowrap font-semibold text-ironman-navy">{amount < 0 ? `− ${formatBdt(-amount)}` : formatBdt(amount)}</dd>
    </div>
  )
}
