'use client'

import { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import type { DivIcon } from 'leaflet'
import { useLocale } from 'next-intl'
import { Crosshair, Search } from 'lucide-react'
import { inputStyle, plainButton } from '@/components/ui/form'
import { shopNow } from '@/lib/shop'
import { say } from '@/lib/words/words'

// Leaflet is client-only.
const MapContainer = dynamic(() => import('react-leaflet').then((m) => m.MapContainer), { ssr: false })
const ZoomControl = dynamic(() => import('react-leaflet').then((m) => m.ZoomControl), { ssr: false })
const TileLayer = dynamic(() => import('react-leaflet').then((m) => m.TileLayer), { ssr: false })
const Marker = dynamic(() => import('react-leaflet').then((m) => m.Marker), { ssr: false })

// Default to central Dhaka.
const DEFAULT_CENTER: [number, number] = [23.7806, 90.4193]

export type AddressMapValue = {
  latitude: number | null
  longitude: number | null
  resolvedAddress?: string | null
}

type AddressMapPickerProps = {
  value: AddressMapValue
  onChange: (value: AddressMapValue) => void
  height?: number
  /** The office writes the address of a caller: the place of this computer would be the wrong one. */
  forOther?: boolean
}

type DragEndEvent = { target: { getLatLng: () => { lat: number; lng: number } } }

export function AddressMapPicker({ value, onChange, height = 280, forOther = false }: AddressMapPickerProps) {
  const language = useLocale()
  const [pin, setPin] = useState<DivIcon | null>(null)
  const [locating, setLocating] = useState(false)
  const [searching, setSearching] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let old = false
    import('@/components/tracking/map-pin').then(({ mapPin }) => !old && setPin(mapPin))
    return () => {
      old = true
    }
  }, [])

  const position: [number, number] = useMemo(() => {
    if (value.latitude != null && value.longitude != null) {
      return [value.latitude, value.longitude]
    }
    return DEFAULT_CENTER
  }, [value.latitude, value.longitude])

  function useMyLocation() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('This browser does not support location')
      return
    }
    setLocating(true)
    setError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          resolvedAddress: value.resolvedAddress ?? null
        })
        setLocating(false)
      },
      (err) => {
        setError(err.message || 'Your location could not be determined')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  async function searchAddress() {
    if (!searchQuery.trim()) return
    setSearching(true)
    setError(null)
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(`${searchQuery}, ${shopNow()?.city ?? 'Dhaka'}, Bangladesh`)}`
      const res = await fetch(url, { headers: { Accept: 'application/json' } })
      if (!res.ok) throw new Error('The address search failed. Please try again.')
      const data = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>
      if (!data.length) {
        setError('No match found. Please place the marker on the map yourself.')
        return
      }
      const hit = data[0]
      onChange({
        latitude: Number(Number(hit.lat).toFixed(6)),
        longitude: Number(Number(hit.lon).toFixed(6)),
        resolvedAddress: hit.display_name
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The address search failed. Please try again.')
    } finally {
      setSearching(false)
    }
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { lat, lng } = event.target.getLatLng()
    onChange({
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lng.toFixed(6)),
      resolvedAddress: value.resolvedAddress ?? null
    })
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-3 pb-1">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute bottom-3.5 left-4 h-5 w-5 text-muted" aria-hidden />
          <input
            className={`${inputStyle} pl-12`}
            aria-label="Search for a landmark or area"
            placeholder="Search for a landmark or area"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault() // the map is part of a bigger form
              void searchAddress()
            }}
          />
        </div>
        <button
          type="button"
          onClick={() => void searchAddress()}
          disabled={searching || !searchQuery.trim()}
          className={`${plainButton} min-h-12`}
        >
          {searching ? 'Searching…' : 'Find'}
        </button>
        {forOther ? null : (
          <button type="button" onClick={useMyLocation} disabled={locating} className={`${plainButton} min-h-12`}>
            <Crosshair className="h-5 w-5" aria-hidden />
            {locating ? 'Locating…' : 'Use my current location'}
          </button>
        )}
      </div>

      <div className="well overflow-hidden" style={{ height }}>
        {pin ? (
          <MapContainer
            center={position}
            zoom={value.latitude != null ? 16 : 12}
            zoomControl={false}
            style={{ height: '100%', width: '100%' }}
            key={`${position[0]}-${position[1]}`}
          >
            <TileLayer
              attribution='&copy; OpenStreetMap contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <ZoomControl zoomInTitle={say('Zoom in', language)} zoomOutTitle={say('Zoom out', language)} />
            <Marker
              title={say('Your gate on the map', language)}
              alt={say('Your gate on the map', language)}
              position={position}
              draggable
              icon={pin}
              eventHandlers={{ dragend: handleDragEnd as any }}
            />
          </MapContainer>
        ) : (
          <div className="grid h-full place-items-center text-sm text-muted">Loading map…</div>
        )}
      </div>

      <p className="text-sm text-muted">{forOther ? 'Drag the marker or search for an address to mark the exact place.' : 'Drag the marker, search for an address or use your current location to mark the exact place.'}</p>
      {error ? <p className="note-bad text-sm font-bold">{error}</p> : null}
    </div>
  )
}
