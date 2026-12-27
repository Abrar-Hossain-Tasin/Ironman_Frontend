'use client'

import { MapPin, Phone } from 'lucide-react'
import { FinishPicture } from '@/components/orders/finish-picture'
import { SameDayMark } from '@/components/orders/same-day'
import { bigMain, bigPlain } from '@/components/ui/form'
import { StopBadge } from '@/components/ui/status-badge'
import { timeText } from '@/lib/days'
import { callsOf, useDoorAction, useSaved } from '@/lib/door'
import { doorVerbs, pieces } from '@/lib/orders'
import { cn, formatBdt } from '@/lib/utils'
import { openLocationSettings, sharingText, type Sharing } from '@/lib/use-share-location'
import type { DoorStop } from '@/types'

type DoorCardProps = {
  door: DoorStop
  sharing: Sharing
  onChanged: () => void
  onStep: (step: 'count' | 'handover' | 'nobody') => void
}

/** One visit: whom, where, what, and the one button that comes next. It stays above the menu, also when the card is long. */
export function DoorCard({ door, sharing, onChanged, onStep }: DoorCardProps) {
  const { stop } = door
  const { place } = stop
  const { busy, send } = useDoorAction(door, onChanged)
  const [, saveCalls] = useSaved<string[]>(callsOf(stop.id), [])
  const toCollect = stop.kind === 'pickup'
  if (!place) return null

  const [next, begin] = (
    stop.state === 'planned'
      ? ['I am on my way', () => void send('on-my-way')]
      : stop.state === 'on_the_way'
        ? ['I am here', () => void send('arrived')]
        : [toCollect ? 'Count the clothes' : 'Hand over the parcel', () => onStep(toCollect ? 'count' : 'handover')]
  ) as [string, () => void]

  return (
    <article data-order={door.orderId} className="card" aria-label={`${doorVerbs[stop.kind]}: ${door.orderNumber}`}>
      <div className={cn('flex items-center justify-between gap-3 rounded-t-[0.6875rem] px-5 py-3 text-white', toCollect ? 'bg-ironman-navy' : 'bg-good')}>
        <p className="whitespace-nowrap text-xl font-bold">{doorVerbs[stop.kind]}</p>
        <p className="text-right font-bold">{timeText(stop)}</p>
      </div>

      <div className="space-y-4 p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-2xl font-bold">{place.contactName}</h2>
            <span className="flex flex-wrap justify-end gap-2">
              {door.sameDay ? <SameDayMark /> : null}
              {stop.state === 'planned' ? null : <StopBadge state={stop.state} />}
            </span>
          </div>
          <p className="text-lg">
            {place.addressLine1}
            {place.addressLine2 ? `, ${place.addressLine2}` : ''}
          </p>
          <p className="text-lg font-bold">{place.area}</p>
        </div>

        {place.contactWay === 'no_bell' ? <p className="note-bad text-lg font-bold">Do not ring the bell. Send a message or call.</p> : null}

        <div className="flex gap-3">
          <a href={`tel:${place.contactPhone}`} className={cn(bigPlain, 'min-h-14')}>
            <Phone className="h-5 w-5" aria-hidden />
            Call
          </a>
          {place.latitude && place.longitude ? (
            <a href={`geo:${place.latitude},${place.longitude}?q=${place.latitude},${place.longitude}`} className={cn(bigPlain, 'min-h-14')}>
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
          {toCollect ? <p>Booked for {formatBdt(door.total)}</p> : <p className={door.due > 0 ? 'text-3xl text-ironman-red-dark' : 'text-3xl text-good'}>{door.due > 0 ? `Due ${formatBdt(door.due)}` : 'Paid'}</p>}
        </div>
        {toCollect ? <p className="text-sm text-muted">{door.due > 0 ? 'Take no money now. The customer pays when the clothes come back.' : 'Take no money now. It is paid already.'}</p> : null}
        {door.payLater ? <p className="note-warn font-bold">The owner allows this customer to pay later.</p> : null}
        {[...(door.specialInstructions ? [door.specialInstructions] : []), ...door.notes].map((note, index) => (
          <p key={index} className="note-warn">
            “{note}”
          </p>
        ))}
        {stop.tripNumber > 1 ? <p>This is trip {stop.tripNumber}. It did not work out before.</p> : null}

        {door.canBegin ? (
          <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 -mx-5 bg-surface px-5 py-2 lg:bottom-4">
            <button type="button" disabled={busy} className={bigMain} onClick={begin}>
              {next}
            </button>
          </div>
        ) : (
          <p className="well p-4 text-center text-lg font-bold">The parcel is still in the shop.</p>
        )}
        {stop.state === 'arrived' ? (
          <button type="button" className={bigPlain} onClick={() => onStep('nobody')}>
            Nobody opens
          </button>
        ) : null}
        {stop.state === 'on_the_way' && sharing !== 'off' ? (
          <div className={sharing === 'on' ? 'text-sm text-muted' : 'note-warn'}>
            <p>{sharingText[sharing]}</p>
            {sharing === 'blocked' && openLocationSettings ? (
              <button type="button" className={cn(bigPlain, 'mt-3 min-h-14')} onClick={openLocationSettings}>
                Open the settings
              </button>
            ) : null}
          </div>
        ) : null}

        <ul className="space-y-1 border-t border-line pt-4">
          {door.lines.map((line) => (
            <li key={line.itemId}>
              <strong>
                {line.counted ?? line.quantity} × {line.clothing}
              </strong>
              , {line.service} <FinishPicture finish={line.finish} />
              {line.notes ? <span className="block text-sm">“{line.notes}”</span> : null}
            </li>
          ))}
          <li className="text-sm text-muted">{door.orderNumber}</li>
        </ul>
        {/* At the end, so that nobody takes something back by mistake too */}
        {stop.state === 'on_the_way' || stop.state === 'arrived' ? (
          <button
            type="button"
            disabled={busy}
            className="btn-text"
            onClick={() => {
              saveCalls(null) // they belonged to the visit that did not happen
              void send('one-step-back', {}, stop.state === 'arrived' ? 'Taken back: you are not there yet' : 'Taken back: you are not on the way')
            }}
          >
            {stop.state === 'arrived' ? 'Not there yet? Take it back' : 'Tapped by mistake? Take it back'}
          </button>
        ) : null}
      </div>
    </article>
  )
}
