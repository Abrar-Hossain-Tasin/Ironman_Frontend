'use client'

import dynamic from 'next/dynamic'
import { agoText } from '@/lib/days'
import type { DeliveryLocation } from '@/types'

const LocationMap = dynamic(() => import('@/components/tracking/location-map'), {
  ssr: false,
  loading: () => <div className="well h-72 animate-pulse" />
})

type LiveLocationPanelProps = {
  title: string
  location: DeliveryLocation | null
  path?: DeliveryLocation[]
  state: 'idle' | 'connecting' | 'live' | 'polling' | 'waiting' | 'error'
  error?: string | null
}

export function LiveLocationPanel({ title, location, path = [], state, error }: LiveLocationPanelProps) {
  return (
    <section className="card p-5" aria-label={title}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="heading">{title}</h2>
        {state === 'live' && location ? <span className="pill bg-good-soft text-good">Live</span> : null}
      </div>
      {location ? (
        <>
          <p className="mb-3 mt-1 text-sm text-muted">
            <span>{location.deliveryManName}</span>, <span>{agoText(location.updatedAt)}</span>
          </p>
          <LocationMap locations={[location]} path={path} />
        </>
      ) : (
        <p className="mt-1 text-sm text-muted">{state === 'error' && error ? error : 'The map will appear as soon as the delivery man’s location is available.'}</p>
      )}
    </section>
  )
}
