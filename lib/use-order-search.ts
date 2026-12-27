'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { keepOrders, keptOrders } from '@/lib/my-orders'
import { useRefresh } from '@/lib/use-refresh'
import { latinDigits } from '@/lib/utils'
import type { OrderSearchResponse, OrderStatus } from '@/types'

export type OrderFilter = { words?: string; status?: OrderStatus[]; from?: string; to?: string }

export function orderSearch(filter: OrderFilter, page: number, size: number) {
  const params = new URLSearchParams({ page: String(page), size: String(size) })
  if (filter.words?.trim()) params.set('q', latinDigits(filter.words.trim()))
  if (filter.from) params.set('from', filter.from)
  if (filter.to) params.set('to', filter.to)
  filter.status?.forEach((status) => params.append('status', status))
  return apiFetch<OrderSearchResponse>(`/orders/search?${params.toString()}`)
}

/**
 * One page of orders, the newest first. Another filter begins at the first page again.
 *
 * @param stays this list also stays on the phone, for the time without internet
 * @param first the page to begin with
 */
export function useOrderSearch(filter: OrderFilter, size: number, stays = false, first = 0) {
  const userId = useAuthStore((state) => state.user?.id)
  const key = JSON.stringify(filter)
  const [place, setPlace] = useState({ key, page: first })
  const page = place.key === key ? place.page : 0
  const [found, setFound] = useState<OrderSearchResponse | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [asked, setAsked] = useState(0)
  const reload = () => setAsked((times) => times + 1)
  // The copy on the phone goes as soon as there is internet
  useRefresh(reload, 60, Boolean(savedAt))

  useEffect(() => {
    let old = false
    setBusy(true)
    // While somebody types, only the last word is asked for
    const timer = window.setTimeout(() => {
      orderSearch(JSON.parse(key) as OrderFilter, page, size)
        .then((next) => {
          if (old) return
          setFound(next)
          setSavedAt(null)
          setError(null)
          if (stays && userId) void keepOrders(userId, next)
        })
        .catch(async (err) => {
          const copy = stays ? await keptOrders(userId, err) : null
          if (old) return
          if (copy) {
            setFound(copy.value)
            setSavedAt(copy.savedAt)
          } else setError(err instanceof Error ? err.message : 'The orders could not be loaded.')
        })
        .finally(() => !old && setBusy(false))
    }, 200)
    return () => {
      old = true
      window.clearTimeout(timer)
    }
  }, [key, page, size, stays, userId, asked])

  return { found, savedAt, busy, error, reload, page, setPage: (next: number) => setPlace({ key, page: next }) }
}
