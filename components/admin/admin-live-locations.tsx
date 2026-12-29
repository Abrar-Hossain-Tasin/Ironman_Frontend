'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { agoText } from '@/lib/days'
import { useAuthStore } from '@/lib/auth-store'
import type { DeliveryLocation } from '@/types'

const LocationMap = dynamic(() => import('@/components/tracking/location-map'), {
  ssr: false,
  loading: () => <div className="well h-80 animate-pulse" />
})

export function AdminLiveLocations() {
  const token = useAuthStore((state) => state.accessToken)
  const [locations, setLocations] = useState<DeliveryLocation[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    let cancelled = false

    async function load() {
      try {
        const nextLocations = await apiFetch<DeliveryLocation[]>('/location/all', { token })
        if (!cancelled) {
          setLocations(nextLocations)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'The live locations could not be loaded.')
        }
      }
    }

    void load()
    const timer = setInterval(() => void load(), 5000)

    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [token])

  // The shop sends only who works here and was heard in the last minutes, so the words and the pins say the same
  const sharing = locations.length
  const onTheWay = locations.filter((location) => location.orderId).length

  return (
    <section className="card mb-6 p-5 sm:p-6">
      <h2 className="heading">Live delivery map</h2>
      <p className="mb-4 mt-1 text-sm text-muted">
        <span>{error ?? (sharing === 0 ? 'Nobody has sent a location in the last 5 minutes.' : sharing === 1 ? '1 delivery man on the map.' : `${sharing} delivery men on the map.`)}</span>{' '}
        {!error && onTheWay ? <span>{onTheWay === 1 ? '1 of them is on the way to a customer.' : `${onTheWay} of them are on the way to a customer.`}</span> : null}
      </p>
      <LocationMap locations={locations} heightClassName="h-80" />
      {/* Pins on the same place hide each other. The list names everybody */}
      {locations.length ? (
        <ul className="lines mt-3 text-sm">
          {locations.map((location) => (
            <li key={location.deliveryManId} className="flex flex-wrap justify-between gap-x-3 py-2">
              <strong>{location.deliveryManName}</strong>
              <span className="text-muted">
                {location.orderNumber ? <span>{`On the way to ${location.orderNumber}`}, </span> : null}
                <span>{agoText(location.updatedAt)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
