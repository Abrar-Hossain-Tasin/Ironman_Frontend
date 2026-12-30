'use client'

import { useEffect, useRef, useState } from 'react'
import { MapPin, MessageSquare, Phone } from 'lucide-react'
import { useLocale } from 'next-intl'
import { PayLaterNote } from '@/components/delivery/door-handover'
import { FinishPicture } from '@/components/orders/finish-picture'
import { SameDayMark } from '@/components/orders/same-day'
import { bigMain, bigPlain } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { StopBadge } from '@/components/ui/status-badge'
import { timeText } from '@/lib/days'
import { callsOf, useDoorAction, useSaved } from '@/lib/door'
import { doorVerbs, isSameDoor, pieces } from '@/lib/orders'
import { useFollowStore } from '@/lib/follow'
import { cn, formatBdt } from '@/lib/utils'
import { say } from '@/lib/words/words'
import { openLocationSettings, sharingText, type Sharing } from '@/lib/use-share-location'
import { useSmallEnough } from '@/lib/use-small-enough'
import type { DoorStop } from '@/types'

type DoorCardProps = {
  door: DoorStop
  sharing: Sharing
  /** Another visit to which he is on the way, or where he stands at the door. */
  left: DoorStop | null
  /** More orders of the same people at the same door. */
  alsoHere: DoorStop[]
  /** He has just finished another one there, so he does not have to drive. */
  isHere: boolean
  onOpen: (door: DoorStop) => void
  onChanged: () => void
  onStep: (step: 'count' | 'handover' | 'nobody') => void
}

/** One visit: whom, where, what, and the one button that comes next. It stays above the menu, also when the card is long. */
export function DoorCard({ door, sharing, left, alsoHere, isHere, onOpen, onChanged, onStep }: DoorCardProps) {
  const { stop } = door
  const { place } = stop
  const { busy, send } = useDoorAction(door, onChanged)
  const [, saveCalls] = useSaved<string[]>(callsOf(stop.id), [])
  const [isSure, setIsSure] = useState(true)
  const customersSee = useFollowStore((state) => state.rule?.customersSee !== false)
  const toCollect = stop.kind === 'pickup'
  const language = useLocale()
  // With big letters these lines belong to the card, or the bar would cover half of the screen
  const [whatPlace, fitsOnTheBar] = useSmallEnough<HTMLDivElement>(0.09)
  const card = useRef<HTMLElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    // With big letters the card begins so low that its button lies under the menu. Then the page opens at the card.
    // Lines above it can come a moment later, so it looks for two seconds, or until he touches the page
    const look = () => {
      const menu = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--menu')) || 0
      if (button.current && button.current.getBoundingClientRect().bottom > window.innerHeight - menu) card.current?.scrollIntoView({ block: 'start' })
    }
    const watcher = new ResizeObserver(look)
    watcher.observe(document.body)
    const signs = ['pointerdown', 'wheel', 'keydown'] as const
    const end = () => {
      watcher.disconnect()
      clearTimeout(clock)
      signs.forEach((sign) => window.removeEventListener(sign, end))
    }
    const clock = setTimeout(end, 2000)
    signs.forEach((sign) => window.addEventListener(sign, end))
    return end
  }, [stop.state])
  if (!place) return null

  const [next, begin] = (stop.state === 'planned' && isHere ? ['I am here', () => void send('arrived')] : stop.state === 'planned' ? ['I am on my way', () => (left && !isSameDoor(left.stop, stop) ? setIsSure(false) : void send('on-my-way'))] : stop.state === 'on_the_way' ? ['I am here', () => void send('arrived')] : [toCollect ? 'Count the clothes' : 'Hand over the parcel', () => onStep(toCollect ? 'count' : 'handover')]) as [string, () => void]

  const atTheDoor = say(`I am at your door for your clothes, ${door.orderNumber}.`, language)
  const what = (
    <div ref={whatPlace} className="flex flex-wrap items-baseline justify-between gap-x-4 text-xl font-bold">
      <p>
        {door.bagNumber ? `Bag ${door.bagNumber}, ` : ''}
        {pieces(door.pieces)}
      </p>
      {toCollect ? <p className="text-base">{door.due > 0 ? 'Take no money now' : 'Paid already'}</p> : <p className={door.due > 0 ? 'text-2xl text-bad' : 'text-2xl text-good'}>{door.due > 0 ? `Money to collect: ${formatBdt(door.due)}` : 'Paid'}</p>}
    </div>
  )

  const [here, before] = [place.contactName, left?.stop.place?.contactName ?? '']
  return (
    <article ref={card} data-order={door.orderId} className="card scroll-mt-2" aria-label={`${doorVerbs[stop.kind]}: ${door.orderNumber}`}>
      <div className={cn('flex flex-wrap items-center justify-between gap-x-3 rounded-t-[0.6875rem] px-5 py-3 text-white', toCollect ? 'bg-ironman-navy' : 'bg-good')}>
        <p className="whitespace-nowrap text-xl font-bold">{doorVerbs[stop.kind]}</p>
        <p className="text-right font-bold">{timeText(stop)}</p>
      </div>

      {/* What he has to know before he rings. The bar with the button floats only over the part below, so it never covers this */}
      <div className="space-y-4 px-5 pt-5">
        {place.contactWay === 'message' ? <p>At the door, send a message.</p> : <p className="note-bad text-lg font-bold">{place.contactWay === 'call' ? 'Please call at the door, do not ring.' : 'Do not ring the bell. Send a message or call.'}</p>}

        {[...(door.specialInstructions ? [door.specialInstructions] : []), ...door.notes].map((note, index) => (
          <p key={index} className="note-warn">
            “{note}”
          </p>
        ))}
      </div>
      <div className="space-y-4 p-5 pt-4">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-2xl font-bold">{place.contactName}</h2>
            <span className="flex flex-wrap justify-end gap-2">
              {door.sameDay ? <SameDayMark /> : null}
              {stop.state === 'planned' ? null : <StopBadge state={stop.state} />}
            </span>
          </div>
          <p className="text-lg">
            <span translate="no">{[place.addressLine1, place.addressLine2].filter(Boolean).join(', ')}</span>
          </p>
          <p className="text-lg font-bold">{place.area}</p>
        </div>

       {place.people.length ? (
          <p>
            <span>Also allowed at the door:</span> <strong translate="no">{place.people.join(', ')}</strong>
          </p>
        ) : null}

        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(6.5rem,100%),1fr))] gap-3">
          {place.contactWay === 'call' ? null : (
            <a href={`sms:${place.contactPhone}?body=${encodeURIComponent(atTheDoor)}`} className={cn(bigPlain, 'min-h-14')}>
              <MessageSquare className="h-5 w-5" aria-hidden />
              Message
            </a>
          )}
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

        {alsoHere.length ? (
          <div className="note-warn font-bold">
            <p>{alsoHere.length === 1 ? 'One more order at this door:' : `${alsoHere.length} more orders at this door:`}</p>
            <ul>
              {alsoHere.map((one) => (
                <li key={one.stop.id}>
                  <span>{doorVerbs[one.stop.kind]}</span>, <span>{one.orderNumber}</span>, <span>{pieces(one.pieces)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {door.canBegin && fitsOnTheBar ? null : what}
        {toCollect ? <p className="text-sm text-muted">{door.due > 0 ? <><span>Take no money now. The customer pays when the clothes come back.</span> <span>Booked for {formatBdt(door.total)}.</span></> : 'Take no money now. It is paid already.'}</p> : null}
        <PayLaterNote door={door} />
        {stop.tripNumber > 1 ? <p className="font-bold">{door.missedBefore === 'not_paid' ? `Trip ${stop.tripNumber}. Last time the customer did not pay.` : door.missedBefore === 'nobody_home' ? `Trip ${stop.tripNumber}. Last time nobody was home.` : `Trip ${stop.tripNumber}. Something was brought before.`}</p> : null}

        {door.canBegin ? (
          // What he has to know stands on the bar too, so the bar never hides it
          <div className="sticky bottom-[var(--menu,calc(4rem+env(safe-area-inset-bottom)))] z-10 -mx-5 space-y-2 border-t border-line bg-surface px-5 pb-3 pt-2 shadow-dock lg:bottom-4">
            {fitsOnTheBar ? what : null}
            <button ref={button} type="button" disabled={busy} className={bigMain} onClick={begin}>
              {next}
            </button>
          </div>
        ) : (
          <p className="well p-4 text-center text-lg font-bold">The parcel is still in the shop.</p>
        )}
        {/* He was at this door a moment ago, but he can have driven away since */}
        {stop.state === 'planned' && isHere && door.canBegin ? (
          <button type="button" disabled={busy} className={bigPlain} onClick={() => (left && !isSameDoor(left.stop, stop) ? setIsSure(false) : void send('on-my-way'))}>
            I am on my way
          </button>
        ) : null}
        {stop.state === 'arrived' ? (
          <button type="button" className={bigPlain} onClick={() => onStep('nobody')}>
            Nobody opens
          </button>
        ) : null}
        {stop.state === 'on_the_way' && sharing !== 'off' ? (
          <div className={sharing === 'on' ? 'text-sm text-muted' : 'note-warn'}>
            <p>{sharingText(sharing, customersSee)}</p>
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
              {line.notes ? <span className="block text-sm typed">“{line.notes}”</span> : null}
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
      {left && !isSure ? (
        <Modal title={`First to ${here}?`} onClose={() => setIsSure(true)}>
          <div className="space-y-4">
            <ul className="space-y-2">
              {[door, left].map((one) => (
                <li key={one.stop.id} className="well px-4 py-2">
                  <strong className="block">{one.stop.place?.contactName}</strong>
                  <span className="block" translate="no">{one.stop.place?.addressLine1}</span>
                  <span className="block text-sm">{one.orderNumber}</span>
                </li>
              ))}
            </ul>
            <p className="text-lg">
              {left.stop.state === 'arrived' ? `You are still at the door of ${before}, and this visit is not finished.` : `${before} has read that you are on the way. If you go to ${here} first, ${before} gets a message that you come later.`}
            </p>
            <button type="button" className={bigMain} onClick={() => (setIsSure(true), onOpen(left))}>
              {`No, back to ${before}`}
            </button>
            <button type="button" disabled={busy} className={bigPlain} onClick={() => (setIsSure(true), void send('on-my-way'))}>
              {`Yes, first to ${here}`}
            </button>
          </div>
        </Modal>
      ) : null}
    </article>
  )
}
