'use client'

import { useCallback, useEffect, useState } from 'react'
import { MetricCard } from '@/components/ui/metric-card'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt } from '@/lib/utils'
import type { PaymentsResponse } from '@/types'
import type { CashOfficeResponse, MoneyDayResponse, RefundsResponse } from '@/types/money'

const sum = (all: number[]) => all.reduce((one, other) => one + other, 0)

/** For the first page of who looks after the money: what came in, what is missing, and what waits. A tap opens the page where it is done. */
export function MoneyToday() {
  const [counts, checks, paysBack] = [useRight('CASH'), useRight('CHECK_PAYMENTS'), useRight('REFUNDS')]
  const [day, setDay] = useState<MoneyDayResponse | null>(null)
  const [cash, setCash] = useState<CashOfficeResponse | null>(null)
  const [payments, setPayments] = useState<PaymentsResponse | null>(null)
  const [back, setBack] = useState<RefundsResponse | null>(null)

  const load = useCallback(async () => {
    await Promise.all([
      apiFetch<MoneyDayResponse>('/admin/money').then(setDay, () => {}),
      counts && apiFetch<CashOfficeResponse>('/admin/cash').then(setCash, () => {}),
      checks && apiFetch<PaymentsResponse>('/payments').then(setPayments, () => {}),
      paysBack && apiFetch<RefundsResponse>('/admin/refunds').then(setBack, () => {})
    ])
  }, [counts, checks, paysBack])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 60)

  const envelopes = cash?.days.flatMap((one) => one.envelopes)
  // The same sum as on the pages of the cash and of the money. Too much from one man does not make good for another
  const missing = day && sum(day.men.map((man) => Math.max(0, man.before)))
  const toCount = envelopes?.filter((one) => one.counted === null).length
  const toPay = back && [...back.toGiveBack, ...back.toPay]
  return (
    <section aria-label="Money today">
      <h2 className="mb-3 text-xl font-bold">Money today</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        <MetricCard label={day ? `Came in today: ${formatBdt(day.cash)} in cash, ${formatBdt(day.bkash)} by bKash` : 'Came in today'} warn={day?.notChecked ? `${formatBdt(day.notChecked)} of it are not verified yet` : undefined} value={day ? formatBdt(day.cash + day.bkash) : '–'} icon="Wallet" href="/money" />
        {counts ? (
          <>
            <MetricCard label="Missing in the envelopes, not cleared yet" value={missing === null ? '–' : formatBdt(missing)} icon="TriangleAlert" href="/admin/cash" />
            <MetricCard label="Envelopes to count" value={String(toCount ?? '–')} icon="Banknote" href="/admin/cash" />
          </>
        ) : null}
        {checks ? <MetricCard label="bKash numbers to verify" value={String(payments?.toCheck.length ?? '–')} icon="CreditCard" href="/admin/payments" /> : null}
        {paysBack ? <MetricCard label={toPay?.length ? `To pay to customers, ${toPay.length === 1 ? '1 payment' : `${toPay.length} payments`}` : 'To pay to customers'} value={toPay ? formatBdt(sum(toPay.map((one) => one.amount))) : '–'} icon="Undo2" href="/admin/refunds" /> : null}
      </div>
    </section>
  )
}
