'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { Check } from 'lucide-react'
import { DoorCard } from '@/components/delivery/door-card'
import { DoorCount } from '@/components/delivery/door-count'
import { DoorHandover } from '@/components/delivery/door-handover'
import { NobodyHome } from '@/components/delivery/nobody-home'
import { mainButton, plainButton } from '@/components/ui/form'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { StopBadge } from '@/components/ui/status-badge'
import { addDays, clockText, dayText, timeText, today } from '@/lib/days'
import { doorVerbs, isOpenVisit, pieces } from '@/lib/orders'
import { useTapList } from '@/lib/tap-list'
import { useMyDay } from '@/lib/use-my-day'
import { useRefresh } from '@/lib/use-refresh'
import { useShareLocation } from '@/lib/use-share-location'
import { formatBdt } from '@/lib/utils'
import type { DoorStop } from '@/types'

const HERE = '/delivery/dashboard'

/** The next visit fills the screen. The others stand below, one tap opens them. */
export function DeliveryDay() {
  const router = useRouter()
  const params = useSearchParams()
  const chosenId = params.get('stop')
  const step = params.get('step')
  const [day, setDay] = useState(today())
  const { list, savedAt, error, load } = useMyDay(day)
  const isToday = day === today()
  const waiting = useTapList((state) => state.taps.filter((tap) => tap.state === 'waiting').length)
  useRefresh(load, 30, !step)

  const stops = list?.stops ?? []
  const open = stops.filter((door) => isOpenVisit(door.stop))
  const begun = open.find((door) => door.stop.state === 'arrived') ?? open.find((door) => door.stop.state === 'on_the_way')
  const next = open.find((door) => door.stop.id === chosenId) ?? begun ?? open.find((door) => door.canBegin) ?? null
  const others = stops.filter((door) => door !== next)
  // The shop takes his place only when it knows that he is on the way
  const sharing = useShareLocation(waiting ? null : (open.find((door) => door.stop.state === 'on_the_way')?.orderId ?? null))

  function changed() {
    void load()
  }

  if (error && !list) return <p className="rounded-lg bg-white p-5 font-semibold text-ironman-red shadow-soft">{error}</p>
  if (!list) return <DetailSkeleton />

  if (next && step === 'count') return <DoorCount door={next} onDone={() => (changed(), router.replace(HERE))} onBack={() => router.back()} />
  if (next && step === 'handover') return <DoorHandover door={next} onReload={changed} onDone={() => (changed(), router.replace(HERE))} onBack={() => router.back()} />
  if (next && step === 'nobody') return <NobodyHome door={next} onDone={() => (changed(), router.replace(HERE))} onBack={() => router.back()} />

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex gap-2" role="group" aria-label="Day">
        {[today(), addDays(today(), 1)].map((one) => (
          <button key={one} type="button" aria-pressed={one === day} className={`${one === day ? mainButton : plainButton} flex-1`} onClick={() => setDay(one)}>
            {dayText(one)}
          </button>
        ))}
      </div>

      {savedAt ? <p className="rounded-lg bg-yellow-50 px-3 py-2 font-semibold text-ironman-navy">No internet. This list is from {clockText(savedAt)}. What the office changed later is not in it.</p> : null}

      {isToday && next ? (
        <DoorCard key={next.stop.id} door={next} sharing={sharing} onChanged={changed} onStep={(name) => router.push(`${HERE}?stop=${next.stop.id}&step=${name}`)} />
      ) : (
        <p className="rounded-lg bg-white p-5 text-lg font-semibold text-ironman-navy shadow-soft">
          {open.length === 0 ? (stops.length ? 'Everything is done.' : `No visits ${isToday ? 'today' : 'on this day'}.`) : `${open.length} ${open.length === 1 ? 'visit' : 'visits'}`}
        </p>
      )}

      {isToday && (list.bags.length || list.back.length) ? (
        <section className="rounded-lg bg-white p-4 shadow-soft" aria-label="Bags for the shop">
          <h2 className="font-bold text-ironman-navy">Give to the shop</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {list.bags.map((bag) => (
              <li key={bag.orderId} className="rounded-lg border border-ironman-navy-100 px-3 py-2 text-sm text-gray-700">
                <strong className="block text-xl text-ironman-navy">{bag.bagNumber}</strong>
                {bag.bagCount > 1 ? `${bag.bagCount} bags, ` : ''}
                {pieces(bag.pieces)}
              </li>
            ))}
            {list.back.map((parcel) => (
              <li key={parcel.orderId} className="rounded-lg border border-ironman-red px-3 py-2 text-sm text-gray-700">
                <strong className="block text-xl text-ironman-navy">Parcel {parcel.orderNumber.slice(-4)}</strong>
                goes back, {pieces(parcel.pieces)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {isToday && !savedAt && waiting === 0 && stops.some((door) => door.stop.finishedAt) ? (
        <p className="flex items-center gap-2 font-semibold text-green-700">
          <Check className="h-5 w-5" aria-hidden />
          Everything is sent. The shop has it.
        </p>
      ) : null}

      {others.length ? (
        <section aria-label="All visits">
          <h2 className="mb-2 font-bold text-ironman-navy">{isToday ? 'The other visits' : 'The list'}</h2>
          <ul className="space-y-2">
            {others.map((door) => (
              <li key={door.stop.id}>
                <OtherVisit door={door} withDay={door.stop.day !== day} onOpen={isToday && isOpenVisit(door.stop) ? () => (router.replace(`${HERE}?stop=${door.stop.id}`), window.scrollTo({ top: 0 })) : null} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

function OtherVisit({ door, withDay, onOpen }: { door: DoorStop; withDay: boolean; onOpen: (() => void) | null }) {
  const { stop } = door
  const content = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="font-bold text-ironman-navy">
          {withDay ? `${dayText(stop.day)}, ` : ''}
          {timeText(stop)}
        </span>
        {stop.state === 'planned' ? null : <StopBadge state={stop.state} />}
      </span>
      <span className="mt-1 block text-gray-700">
        <strong>{doorVerbs[stop.kind]}</strong>, {stop.place?.contactName}, {stop.place?.addressLine1}, {stop.place?.area}
      </span>
      {stop.kind === 'delivery' && isOpenVisit(stop) ? <span className="mt-1 block font-bold text-ironman-navy">{door.due > 0 ? `Due ${formatBdt(door.due)}` : 'Paid'}</span> : null}
      {stop.kind === 'delivery' && stop.state === 'planned' && !door.canBegin ? <span className="mt-1 block text-sm text-gray-600">The parcel is still in the shop.</span> : null}
    </>
  )
  const box = 'block w-full rounded-lg border border-ironman-navy-100 bg-white p-3 text-left'
  return onOpen ? (
    <button type="button" onClick={onOpen} className={`${box} focus-ring`}>
      {content}
    </button>
  ) : (
    <div className={`${box} opacity-80`}>{content}</div>
  )
}
