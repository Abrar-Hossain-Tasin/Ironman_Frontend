'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { pieces } from '@/lib/orders'
import { useRight } from '@/lib/auth-store'
import { isApp } from '@/lib/phone'
import { placeNames } from '@/lib/pieces'
import { useRefresh } from '@/lib/use-refresh'
import { cn } from '@/lib/utils'
import type { PlacesResponse } from '@/types'

/** Every piece that was collected and is not yet returned. All numbers together are the total. */
export function AllPlaces() {
  const opensOrders = useRight('SEE_ALL_ORDERS') && !isApp
  const [places, setPlaces] = useState<PlacesResponse | null>(null)
  const [loadedAt, setLoadedAt] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setPlaces(await apiFetch<PlacesResponse>('/shop/places'))
      setLoadedAt(new Date().toISOString())
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The places could not be loaded.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30)

  if (!places) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={5} />
  const order = Object.keys(placeNames)
  const rows = [...places.places].sort((one, other) => order.indexOf(one.place) - order.indexOf(other.place))

  return (
    <section aria-label="Where everything is" className="card p-5">
      <p className="text-3xl font-bold">{pieces(places.total)}</p>
      <p className="text-sm text-muted">collected and not yet returned. {loadedAt ? `This list is from ${momentText(loadedAt)}.` : ''}</p>
      {error ? <LoadError text={error} onRetry={load} className="mt-3" /> : null}
      <ul className="lines mt-3">
        {rows.map((row) => {
          const key = `${row.place}-${row.personId}`
          const isBad = row.place === 'missing'
          return (
            <li key={key}>
              <button type="button" aria-expanded={open === key} className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left" onClick={() => setOpen(open === key ? null : key)}>
                <span>
                  <strong className={isBad ? 'text-ironman-red-dark' : undefined}>{placeNames[row.place] ?? row.place}</strong>
                  {row.person ? <span className="block text-sm text-muted">{isBad ? `${row.person} had it last` : row.person}</span> : null}
                </span>
                <span className={cn('text-xl font-bold', isBad && 'text-ironman-red-dark')}>{row.pieces}</span>
              </button>
              {open === key ? (
                <ul className="well mb-3 space-y-1 p-3 text-sm text-muted">
                  {row.orders.map((one) => (
                    <li key={one.id} className="flex justify-between gap-3">
                      <span>
                        {opensOrders ? <OrderLink id={one.id} number={one.number} /> : <strong>{one.number}</strong>}: {one.what}
                      </span>
                      <span className="font-bold">{one.pieces}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function OrderLink({ id, number }: { id: string; number: string }) {
  return (
    <Link href={`/admin/orders/${id}`} className="link">
      {number}
    </Link>
  )
}
