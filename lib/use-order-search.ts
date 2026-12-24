'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import type { OrderSearchResponse, OrderStatus } from '@/types'

export type OrderFilter = { words?: string; status?: OrderStatus[]; from?: string; to?: string }

export function orderSearch(filter: OrderFilter, page: number, size: number) {
  const params = new URLSearchParams({ page: String(page), size: String(size) })
  if (filter.words?.trim()) params.set('q', filter.words.trim())
  if (filter.from) params.set('from', filter.from)
  if (filter.to) params.set('to', filter.to)
  filter.status?.forEach((status) => params.append('status', status))
  return apiFetch<OrderSearchResponse>(`/orders/search?${params.toString()}`)
}

/** One page of orders, the newest first. Another filter begins at the first page again. */
export function useOrderSearch(filter: OrderFilter, size: number) {
  const key = JSON.stringify(filter)
  const [place, setPlace] = useState({ key, page: 0 })
  const page = place.key === key ? place.page : 0
  const [found, setFound] = useState<OrderSearchResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let old = false
    setBusy(true)
    // While somebody types, only the last word is asked for
    const timer = window.setTimeout(() => {
      orderSearch(JSON.parse(key) as OrderFilter, page, size)
        .then((next) => {
          if (old) return
          setFound(next)
          setError(null)
        })
        .catch((err) => !old && setError(err instanceof Error ? err.message : 'The orders could not be loaded.'))
        .finally(() => !old && setBusy(false))
    }, 200)
    return () => {
      old = true
      window.clearTimeout(timer)
    }
  }, [key, page, size])

  return { found, busy, error, page, setPage: (next: number) => setPlace({ key, page: next }) }
}
