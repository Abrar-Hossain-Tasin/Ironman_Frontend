'use client'

import L from 'leaflet'
import { useEffect, useMemo } from 'react'
import { useLocale } from 'next-intl'
import { MapContainer, Marker, Polyline, TileLayer, useMap, ZoomControl } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { say } from '@/lib/words/words'
import type { WayGap, WayPoint, WayStay } from '@/types'

type WayMapProps = {
  points: WayPoint[]
  stays: WayStay[]
  gaps: WayGap[]
  /** The number of the stay that was tapped in the list. */
  chosen: number | null
  onChoose: (index: number) => void
}

type Spot = [number, number]
const spot = ({ latitude, longitude }: { latitude: number; longitude: number }): Spot => [Number(latitude), Number(longitude)]

const numbered = (number: number, isChosen: boolean, hasVisit: boolean) =>
  new L.DivIcon({
    className: '',
    html: `<span class="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-sm font-bold text-white shadow ${hasVisit ? 'bg-good' : 'bg-bad'} ${isChosen ? 'ring-4 ring-ironman-navy' : ''}">${number}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  })
const end = new L.DivIcon({ className: '', html: '<span class="block h-4 w-4 rounded-full border-2 border-white bg-ironman-navy shadow"></span>', iconSize: [16, 16], iconAnchor: [8, 8] })

/** The way of one day. Where nobody knows it, the line is broken and red. */
export default function WayMap({ points, stays, gaps, chosen, onChoose }: WayMapProps) {
  const { parts, holes } = useMemo(() => {
    const parts: Spot[][] = [[]]
    const holes: Spot[][] = []
    points.forEach((point, index) => {
      const before = points[index - 1]
      if (before && gaps.some((gap) => gap.from < point.at && gap.until > before.at)) {
        holes.push([spot(before), spot(point)])
        parts.push([])
      }
      parts[parts.length - 1].push(spot(point))
    })
    return { parts, holes }
  }, [points, gaps])
  const last = points[points.length - 1]
  const language = useLocale()
  if (!last) return null

  return (
    <div className="well h-80 overflow-hidden sm:h-[26rem]">
      <MapContainer center={spot(last)} zoom={15} scrollWheelZoom={false} zoomControl={false} className="h-full w-full">
        <ZoomControl zoomInTitle={say('Zoom in', language)} zoomOutTitle={say('Zoom out', language)} />
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Viewport points={points} chosen={chosen === null ? null : (stays[chosen] ?? null)} />
        {parts.map((part, index) => (
          <Polyline key={`way-${index}`} positions={part} pathOptions={{ color: 'rgb(var(--navy))', weight: 4, opacity: 0.8 }} />
        ))}
        {holes.map((hole, index) => (
          <Polyline key={`hole-${index}`} positions={hole} pathOptions={{ color: 'rgb(var(--red))', weight: 3, dashArray: '6 8' }} />
        ))}
        <Marker position={spot(last)} icon={end} interactive={false} />
        {stays.map((stay, index) => (
          <Marker key={stay.from} position={spot(stay)} icon={numbered(index + 1, chosen === index, Boolean(stay.visit))} eventHandlers={{ click: () => onChoose(index) }} />
        ))}
      </MapContainer>
    </div>
  )
}

function Viewport({ points, chosen }: { points: WayPoint[]; chosen: WayStay | null }) {
  const map = useMap()
  const first = points[0]?.at
  // Not with every new point, or the map would run away from somebody who looks at one corner of it
  useEffect(() => {
    map.fitBounds(L.latLngBounds(points.map(spot)), { maxZoom: 16, padding: [32, 32] })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, first])
  useEffect(() => {
    if (chosen) map.setView(spot(chosen), 17)
  }, [map, chosen])
  return null
}
