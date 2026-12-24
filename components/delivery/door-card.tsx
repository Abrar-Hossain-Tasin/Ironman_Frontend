'use client'

import { MapPin, Phone } from 'lucide-react'
import { FinishPicture } from '@/components/orders/finish-picture'
import { StopBadge } from '@/components/ui/status-badge'
import { timeText } from '@/lib/days'
import { useDoorAction } from '@/lib/door'
import { doorVerbs, pieces } from '@/lib/orders'
import { cn, formatBdt } from '@/lib/utils'
import type { DoorStop } from '@/types'

export const bigButton = 'focus-ring flex min-h-16 w-full items-center justify-center gap-2 rounded-lg px-4 text-lg font-bold disabled:opacity-60'
export const bigMain = `${bigButton} bg-ironman-red text-white`
export const bigPlain = `${bigButton} border-2 border-ironman-navy bg-white text-ironman-navy`

type DoorCardProps = {
  door: DoorStop
  sharing: 'off' | 'on' | 'blocked'
  onChanged: (door: DoorStop) => void
  onStep: (step: 'count' | 'handover' | 'nobody') => void
}

/** One visit: whom, where, what, and the one button that comes next, always at the same place. */
export function DoorCard({ door, sharing, onChanged, onStep }: DoorCardProps) {
  const { stop } = door
  const { place } = stop
  const { busy, send } = useDoorAction(onChanged)
  const toCollect = stop.kind === 'pickup'
  if (!place) return null

  return (
    <article className="rounded-lg bg-white shadow-soft" aria-label={`${doorVerbs[stop.kind]} ${door.orderNumber}`}>
      <div className={cn('flex items-center justify-between gap-3 rounded-t-lg px-4 py-3 text-white', toCollect ? 'bg-ironman-navy' : 'bg-green-700')}>
        <p className="text-2xl font-bold uppercase">{doorVerbs[stop.kind]}</p>
        <p className="text-lg font-bold">{timeText(stop)}</p>
      </div>

      <div className="space-y-4 p-4 text-ironman-navy">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-2xl font-bold">{place.contactName}</h2>
            {stop.state === 'planned' ? null : <StopBadge state={stop.state} />}
          </div>
          <p className="mt-1 text-lg">
            {place.addressLine1}
            {place.addressLine2 ? `, ${place.addressLine2}` : ''}
          </p>
          <p className="text-lg font-bold">{place.area}</p>
        </div>

        {place.contactWay === 'no_bell' ? <p className="rounded-lg bg-ironman-red-50 px-3 py-2 text-lg font-bold text-ironman-red">Do not ring the bell. Send a message or call.</p> : null}

        <div className="grid grid-cols-2 gap-3">
          <a href={`tel:${place.contactPhone}`} className={bigPlain}>
            <Phone className="h-5 w-5" aria-hidden />
            Call
          </a>
          {place.latitude && place.longitude ? (
            <a href={`geo:${place.latitude},${place.longitude}?q=${place.latitude},${place.longitude}`} className={bigPlain}>
              <MapPin className="h-5 w-5" aria-hidden />
              Map
            </a>
          ) : null}
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xl font-bold">
          <p>
            {door.bagNumber ? `Bag ${door.bagNumber}, ` : ''}
            {pieces(door.pieces)}
          </p>
          {toCollect ? <p>{formatBdt(door.total)}</p> : <p className={door.due > 0 ? 'text-3xl text-ironman-red' : 'text-3xl text-green-700'}>{door.due > 0 ? `Due ${formatBdt(door.due)}` : 'Paid'}</p>}
        </div>
        {door.payLater ? <p className="rounded-lg bg-yellow-50 px-3 py-2 font-semibold">The owner allows this customer to pay later.</p> : null}
        <ul className="space-y-1 text-gray-700">
          {door.lines.map((line) => (
            <li key={line.itemId}>
              <strong>
                {line.counted ?? line.quantity} × {line.clothing}
              </strong>
              , {line.service} <FinishPicture finish={line.finish} />
              {line.notes ? <span className="block text-sm">“{line.notes}”</span> : null}
            </li>
          ))}
        </ul>
        {[...(door.specialInstructions ? [door.specialInstructions] : []), ...door.notes].map((note, index) => (
          <p key={index} className="rounded-lg bg-yellow-50 px-3 py-2">
            “{note}”
          </p>
        ))}
        {stop.tripNumber > 1 ? <p className="text-gray-700">This is trip {stop.tripNumber}. It did not work out before.</p> : null}
        <p className="text-sm text-gray-600">{door.orderNumber}</p>
      </div>

      <div className="sticky bottom-0 space-y-3 rounded-b-lg border-t border-ironman-navy-100 bg-white p-4">
        {stop.state === 'on_the_way' && sharing !== 'off' ? (
          <p className="text-sm text-gray-600">{sharing === 'on' ? 'The customer sees on the map where you are.' : 'This phone does not tell where you are, so the customer sees no map.'}</p>
        ) : null}
        {!door.canBegin ? <p className="font-semibold">The parcel is still in the shop.</p> : null}
        {door.canBegin && stop.state === 'planned' ? (
          <button type="button" disabled={busy} className={bigMain} onClick={() => void send(`/delivery/stops/${stop.id}/on-my-way`)}>
            I am on my way
          </button>
        ) : null}
        {stop.state === 'on_the_way' ? (
          <button type="button" disabled={busy} className={bigMain} onClick={() => void send(`/delivery/stops/${stop.id}/arrived`)}>
            I am here
          </button>
        ) : null}
        {stop.state === 'arrived' ? (
          <>
            {toCollect ? (
              <button type="button" className={bigMain} onClick={() => onStep('count')}>
                Count the clothes
              </button>
            ) : (
              <button type="button" className={bigMain} onClick={() => onStep('handover')}>
                Hand over the parcel
              </button>
            )}
            <button type="button" className={bigPlain} onClick={() => onStep('nobody')}>
              Nobody opens
            </button>
          </>
        ) : null}
      </div>
    </article>
  )
}
