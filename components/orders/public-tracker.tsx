'use client'

import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import { Search } from 'lucide-react'
import { apiFetch, endpoints } from '@/lib/api'
import { useRefresh } from '@/lib/use-refresh'
import { TrackingTimeline } from '@/components/ui/tracking-timeline'
import { latinDigits } from '@/lib/utils'
import type { PublicTrackingEvent } from '@/types'

export function PublicTracker() {
  // The link in our emails brings the number along.
  const [orderNumber, setOrderNumber] = useState(useSearchParams().get('order') ?? '')
  const [lastDigits, setLastDigits] = useState('')
  const [events, setEvents] = useState<PublicTrackingEvent[]>([])
  // Where the steps on the page come from. It stays when somebody types a new number.
  const [shown, setShown] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const address = endpoints.tracking(orderNumber.trim(), lastDigits)
    setLoading(true)
    setError(null)
    try {
      setEvents(await apiFetch<PublicTrackingEvent[]>(address))
      setShown(address)
    } catch (err) {
      setEvents([])
      setShown(null)
      setError(err instanceof Error ? err.message : 'Tracking not found')
    } finally {
      setLoading(false)
    }
  }

  useRefresh(
    async () => {
      try {
        if (shown) setEvents(await apiFetch<PublicTrackingEvent[]>(shown))
      } catch {
        // The steps on the page stay. The next try comes by itself.
      }
    },
    30,
    shown !== null
  )

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <form onSubmit={search} className="h-fit rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft">
        <h1 className="text-2xl font-bold text-ironman-navy">Track Order</h1>
        <label className="mt-5 block">
          <span className="text-xs font-medium uppercase tracking-wide text-gray-500">Order number</span>
          <input
            value={orderNumber}
            onChange={(event) => setOrderNumber(event.target.value)}
            required
            className="tap-target mt-2 w-full rounded-lg border border-ironman-navy-100 bg-ironman-navy-50 px-3 py-2 focus-ring"
            placeholder="IRM-20240501-0042"
          />
        </label>
        <label className="mt-4 block">
          <span className="text-xs font-medium uppercase tracking-wide text-gray-500">Last 4 digits of the customer’s phone number</span>
          <input
            value={lastDigits}
            onChange={(event) => setLastDigits(latinDigits(event.target.value).replace(/\D/g, '').slice(0, 4))}
            required
            minLength={4}
            inputMode="numeric"
            className="tap-target mt-2 w-full rounded-lg border border-ironman-navy-100 bg-ironman-navy-50 px-3 py-2 focus-ring"
            placeholder="5678"
          />
        </label>
        <button className="tap-target focus-ring mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-ironman-red px-4 py-2 font-semibold text-white disabled:opacity-70" type="submit" disabled={loading}>
          <Search className="h-5 w-5" aria-hidden />
          {loading ? 'Searching…' : 'Track'}
        </button>
        {error ? <p className="mt-4 rounded-lg bg-ironman-red-50 px-3 py-2 text-sm font-semibold text-ironman-red">{error}</p> : null}
      </form>
      <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft">
        {events.length ? <TrackingTimeline events={events} /> : <p className="text-sm font-semibold text-ironman-navy">Type both numbers to see where the order is. The phone number is the one you gave us when you booked.</p>}
      </section>
    </div>
  )
}
