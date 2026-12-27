'use client'

import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import { Search } from 'lucide-react'
import { HeroDrawing } from '@/components/public/drawings'
import { apiFetch, endpoints } from '@/lib/api'
import { useRefresh } from '@/lib/use-refresh'
import { Field, inputStyle, mainButton } from '@/components/ui/form'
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
    const address = endpoints.tracking(orderNumber.trim().toUpperCase(), lastDigits)
    setLoading(true)
    setError(null)
    try {
      setEvents(await apiFetch<PublicTrackingEvent[]>(address))
      setShown(address)
    } catch (err) {
      setEvents([])
      setShown(null)
      setError(err instanceof Error ? err.message : 'We could not find this order')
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
      <form onSubmit={search} className="card h-fit space-y-5 p-6">
        <Field label="Order number">
          <input
            value={orderNumber}
            onChange={(event) => setOrderNumber(latinDigits(event.target.value))}
            required
            className={inputStyle}
            placeholder="For example: IRM-20270501-0042"
          />
        </Field>
        <Field label="Last 4 digits of your phone number">
          <input
            value={lastDigits}
            onChange={(event) => setLastDigits(latinDigits(event.target.value).replace(/\D/g, '').slice(0, 4))}
            required
            pattern="\d{4}"
            title="Please enter 4 digits."
            inputMode="numeric"
            className={inputStyle}
            placeholder="For example: 5678"
          />
        </Field>
        <button className={`${mainButton} w-full`} type="submit" disabled={loading}>
          <Search className="h-5 w-5" aria-hidden />
          {loading ? 'Searching…' : 'Track'}
        </button>
        {error ? <p className="note-bad font-bold">{error}</p> : null}
      </form>
      {events.length ? (
        <section className="card p-6">
          <TrackingTimeline events={events} />
        </section>
      ) : (
        <div className="hidden place-items-center rounded-xl border border-dashed border-line bg-page p-10 lg:grid" aria-hidden>
          <HeroDrawing drawing="van" className="w-full max-w-60" />
        </div>
      )}
    </div>
  )
}
