'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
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
          setError(err instanceof Error ? err.message : 'Could not load live locations')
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

  return (
    <section className="card mb-6 p-5 sm:p-6">
      <h2 className="heading">Live delivery map</h2>
      <p className="mb-4 mt-1 text-sm text-muted">{error ?? (locations.length === 0 ? 'Nobody shows a place at the moment.' : locations.length === 1 ? '1 delivery man shows where he is' : `${locations.length} delivery men show where they are`)}</p>
      <LocationMap locations={locations} heightClassName="h-80" />
    </section>
  )
}
