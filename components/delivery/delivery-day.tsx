'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { DoorCard } from '@/components/delivery/door-card'
import { DoorCount } from '@/components/delivery/door-count'
import { DoorHandover } from '@/components/delivery/door-handover'
import { NobodyHome } from '@/components/delivery/nobody-home'
import { SameDayMark } from '@/components/orders/same-day'
import { plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { ShownOrder } from '@/components/ui/shown-order'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { StopBadge } from '@/components/ui/status-badge'
import { addDays, clockText, dayText, timeText, today } from '@/lib/days'
import { doorVerbs, isOpenVisit, isSameDoor, pieces } from '@/lib/orders'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { saveCash } from '@/lib/my-day'
import { toCollect } from '@/lib/to-collect'
import { toast } from '@/lib/toast'
import { useTapList, waitingOf } from '@/lib/tap-list'
import { bagsInHand } from '@/lib/taps'
import { useMyDay } from '@/lib/use-my-day'
import { useRefresh } from '@/lib/use-refresh'
import { useShareLocation } from '@/lib/use-share-location'
import { cn, formatBdt } from '@/lib/utils'
import type { DoorStop } from '@/types'
import type { MyCashResponse } from '@/types/money'

const HERE = '/delivery/dashboard'
/**
 * The same page with another visit or step. Not with the router: on the website it asks the internet for every address,
 * and at a door there may be none.
 */
const show = (address: string) => window.history.replaceState(null, '', address)
const back = () => window.history.back()

/** So long he is probably still at the door where he has just finished. */
const STILL_THERE = 30 * 60_000

/** Orders for one door follow each other, at the place of the first one. */
function besideEachOther(doors: DoorStop[]) {
  return doors.filter((door, index) => !doors.slice(0, index).some((one) => isSameDoor(one.stop, door.stop))).flatMap((first) => [first, ...doors.filter((door) => door !== first && isSameDoor(first.stop, door.stop))])
}

/** The parcel is gone, but not all of the money was right: the bKash number was used before, or the phone showed an old total. */
const isNotPaidInFull = ({ stop, due, payLater }: DoorStop) => stop.kind === 'delivery' && stop.state === 'done' && due > 0 && !payLater

/** The next visit fills the screen. The others stand below, one tap opens them. */
export function DeliveryDay() {
  const params = useSearchParams()
  const chosenId = params.get('stop')
  const step = params.get('step')
  const order = params.get('order')
  const [day, setDay] = useState(today())
  /** A message was tapped: its visit is looked for today, and then tomorrow. */
  const [sought, setSought] = useState(order)
  const [asked, setAsked] = useState(order)
  if (order !== asked) {
    setAsked(order)
    setSought(order)
    if (order) setDay(today())
  }
  const { list, savedAt, error, load } = useMyDay(day)
  const isToday = day === today()
  const isRead = useTapList((state) => state.isRead)
  const waits = useTapList((state) => state.taps).filter((tap) => tap.state === 'waiting')
  const waiting = waits.length
  const userId = useAuthStore((state) => state.user?.id)
  const mine = useTapList((state) => waitingOf(state.taps, userId).length)
  useRefresh(load, 30, !step)
  // What waited has an answer now, also if it was refused. So the internet is back, and the list is old
  useEffect(() => {
    if (mine === 0) void load()
  }, [mine, load])

  const stops = list?.stops ?? []
  // He may open the page of his cash for the first time where there is no internet. So this phone knows the amount before
  const doneCount = stops.filter((door) => door.stop.finishedAt).length
  const isFresh = Boolean(list) && !savedAt
  useEffect(() => {
    if (isFresh && userId) void apiFetch<MyCashResponse>('/delivery/cash').then((cash) => saveCash(userId, cash)).catch(() => {})
  }, [isFresh, doneCount, userId])
  const allOpen = stops.filter((door) => isOpenVisit(door.stop))
  /** He cannot go there before the shop gives him the parcel, so it is no visit that is left for him now. */
  const inTheShop = isToday ? allOpen.filter((door) => door.stop.kind === 'delivery' && door.stop.state === 'planned' && !door.canBegin && door.stop.id !== chosenId && door.orderId !== order) : []
  const open = allOpen.filter((door) => !inTheShop.includes(door))
  /** Where he was a moment ago. Another order of the same people comes next, before he drives on. */
  const last = stops.filter((door) => door.stop.state === 'done' && door.stop.finishedAt).sort((one, other) => (other.stop.finishedAt ?? '').localeCompare(one.stop.finishedAt ?? ''))[0]
  const isHere = (door: DoorStop) => Boolean(last && door.canBegin && isSameDoor(door.stop, last.stop) && Date.now() - new Date(last.stop.finishedAt ?? 0).getTime() < STILL_THERE)
  const begun = open.find((door) => door.stop.state === 'arrived') ?? open.find((door) => door.stop.state === 'on_the_way')
  // Only today one visit fills the screen. For tomorrow all of them stand in the list
  const next = isToday ? (open.find((door) => door.stop.id === chosenId || door.orderId === order) ?? begun ?? open.find(isHere) ?? open.find((door) => door.canBegin) ?? open[0] ?? null) : null
  /** He has not finished there, and is about to go to another customer. */
  const left = open.find((door) => door !== next && (door.stop.state === 'arrived' || door.stop.state === 'on_the_way')) ?? null
  const others = besideEachOther(open.filter((door) => door !== next))
  const alsoHere = next ? others.filter((door) => door.canBegin && isSameDoor(door.stop, next.stop)) : []
  const finished = stops.filter((door) => !isOpenVisit(door.stop))
  const refused = useTapList((state) => state.taps.some((tap) => tap.userId === userId && tap.state === 'refused'))
  const money = toCollect(open)
  const onTheWay = open.find((door) => door.stop.state === 'on_the_way')
  // The shop takes his place only when it knows that he is on the way
  const isKnown = !waits.some((tap) => tap.stopId === onTheWay?.stop.id)
  const sharing = useShareLocation(list && isRead && isToday ? (onTheWay?.orderId ?? null) : undefined, isKnown)

  const isOnList = stops.some((door) => door.orderId === order)
  const isLoaded = Boolean(list)
  const isLost = Boolean(error) && !list
  useEffect(() => {
    if (!sought || !(isLoaded || (isLost && !isToday))) return
    if (isOnList) return setSought(null)
    if (isToday) return setDay(addDays(today(), 1))
    setSought(null)
    setDay(today())
    toast.warning('This visit is not on your list any more.')
  }, [isOnList, isLoaded, isLost, isToday, sought])

  function changed() {
    void load()
  }

  function openVisit(door: DoorStop) {
    show(`${HERE}?stop=${door.stop.id}`)
    window.scrollTo({ top: 0 })
  }

  if (error && !list) return <LoadError text={error} onRetry={load} />
  if (!list) return <DetailSkeleton />

  if (next && step === 'count') return <DoorCount door={next} usedBags={bagsInHand(list, next.orderId)} onDone={() => (changed(), show(HERE))} onBack={back} />
  if (next && step === 'handover') return <DoorHandover door={next} isOffline={Boolean(savedAt)} onReload={changed} onDone={() => (changed(), show(HERE))} onBack={back} />
  if (next && step === 'nobody') return <NobodyHome door={next} onDone={() => (changed(), show(HERE))} onBack={back} />

  return (
    <div className="max-w-xl space-y-5">
      {isOnList ? <ShownOrder key={day} list={list} /> : null}
      <div className="flex gap-3" role="group" aria-label="Day">
        {[today(), addDays(today(), 1)].map((one) => (
          <button key={one} type="button" aria-pressed={one === day} className={`${plainButton} min-h-12 flex-1 text-base`} onClick={() => setDay(one)}>
            {dayText(one)}
          </button>
        ))}
      </div>

      {/* One note for both, or on a small phone the notes push the visit out of the screen */}
      {mine ? (
        <Link href="/delivery/waiting" className="note-warn block font-bold">
          {savedAt ? `No internet. List from ${clockText(savedAt)}, ${mine} ${mine === 1 ? 'step waits' : 'steps wait'} here.` : `${mine} ${mine === 1 ? 'step waits' : 'steps wait'} on this phone until the internet is back.`}
        </Link>
      ) : savedAt ? (
        <p className="note-warn font-bold">No internet. This list is from {clockText(savedAt)}. What the office changed later is not in it.</p>
      ) : null}

      {isToday && open.length ? (
        <p className="flex flex-wrap justify-between gap-x-4 font-bold">
          <span>{open.length === 1 ? '1 visit left' : `${open.length} visits left`}</span>
          {money > 0 ? <span>{`Money to collect: ${formatBdt(money)}`}</span> : null}
        </p>
      ) : null}

      {isToday && next ? (
        <DoorCard key={next.stop.id} door={next} sharing={sharing} left={left} alsoHere={alsoHere} isHere={isHere(next)} onOpen={openVisit} onChanged={changed} onStep={(name) => window.history.pushState(null, '', `${HERE}?stop=${next.stop.id}&step=${name}`)} />
      ) : (
        <p className="card p-5 text-lg font-bold">{open.length === 0 ? (inTheShop.length ? 'Nothing to do now. The next parcels are still in the shop.' : stops.length ? 'Everything is done.' : `No visits ${isToday ? 'today' : 'on this day'}.`) : `${open.length} ${open.length === 1 ? 'visit' : 'visits'}`}</p>
      )}

      {isToday && (list.bags.length || list.back.length) ? (
        <section className="card p-5" aria-label="Bags for the shop">
          <h2 className="heading">Give to the shop</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {list.bags.map((bag) => (
              <li key={bag.orderId + bag.bagNumber} className={cn('well px-4 py-2 text-sm text-muted', bag.apart && 'border border-alarm')}>
                <strong className="block text-xl">{bag.bagNumber}</strong>
                {/* Two bags with the same number can only be told apart by the order */}
                <span className="block">{bag.orderNumber.slice(-4)}</span>
                {bag.bagCount > 1 ? `${bag.bagCount} bags, ` : ''}
                {pieces(bag.pieces)}
                {bag.apart ? <strong className="block text-bad">Keep it apart. The office looks at it.</strong> : null}
              </li>
            ))}
            {list.back.map((parcel) => (
              <li key={parcel.orderId} className="well border border-alarm px-4 py-2 text-sm text-muted">
                <strong className="block text-xl">Parcel {parcel.orderNumber.slice(-4)}</strong>
                goes back, {pieces(parcel.pieces)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {isToday
        ? finished.filter(isNotPaidInFull).map((door) => (
            <div key={door.stop.id} className="note-bad font-bold">
              <p>
                {door.stop.place?.contactName}, {door.orderNumber}
              </p>
              {door.lessPaid ? <p>{door.lessPaid.startsWith('The bKash') ? 'The bKash number was used before.' : 'Your phone had no internet and showed another amount.'}</p> : null}
              <p>{formatBdt(door.due)} are still due. The office has it on its list and calls the customer.</p>
            </div>
          ))
        : null}

      {isToday && !savedAt && waiting === 0 && !refused && !finished.some(isNotPaidInFull) && stops.some((door) => door.stop.finishedAt) ? (
        <p className="flex items-center gap-2 font-bold text-good">
          <Check className="h-5 w-5" aria-hidden />
          Everything is sent. The shop has it.
        </p>
      ) : null}

      {others.length ? (
        <section aria-label="All visits">
          <h2 className="heading mb-3">{isToday ? 'The other visits' : 'The list'}</h2>
          <ul className="card lines overflow-hidden">
            {others.map((door) => (
              <li key={door.stop.id} data-order={door.orderId}>
                <OtherVisit door={door} withDay={door.stop.day !== day} onOpen={isToday && isOpenVisit(door.stop) ? () => openVisit(door) : null} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {inTheShop.length ? (
        <details className="card overflow-hidden">
          <summary className="heading flex min-h-14 cursor-pointer items-center px-5">Still in the shop, {inTheShop.length}</summary>
          <ul className="lines">
            {inTheShop.map((door) => (
              <li key={door.stop.id} data-order={door.orderId}>
                <OtherVisit door={door} withDay={false} onOpen={() => openVisit(door)} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {finished.length ? (
        <details className="card overflow-hidden" open={finished.some((door) => door.orderId === order) || undefined}>
          <summary className="heading flex min-h-14 cursor-pointer items-center px-5">Finished, {finished.length}</summary>
          <ul className="lines">
            {finished.map((door) => (
              <li key={door.stop.id} data-order={door.orderId}>
                <OtherVisit door={door} withDay={door.stop.day !== day} onOpen={null} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  )
}

/** He counts his cash in the head, so the cash stands apart from what came with bKash or before. */
function cashText({ cash, paid }: DoorStop) {
  if (cash === null || cash === undefined) return `${formatBdt(paid)} paid`
  if (cash <= 0) return 'No cash taken'
  return paid > cash ? `${formatBdt(cash)} in cash, ${formatBdt(paid - cash)} by bKash or before` : `${formatBdt(cash)} in cash`
}

function OtherVisit({ door, withDay, onOpen }: { door: DoorStop; withDay: boolean; onOpen: (() => void) | null }) {
  const { stop } = door
  const content = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="text-lg font-bold">
          {withDay ? `${dayText(stop.day)}, ` : ''}
          {timeText(stop)}
        </span>
        <span className="flex flex-wrap justify-end gap-2">
          {door.sameDay && isOpenVisit(stop) ? <SameDayMark /> : null}
          {stop.state === 'planned' ? null : <StopBadge state={stop.state} />}
        </span>
      </span>
      <span className="mt-1 block">
        <strong>{doorVerbs[stop.kind]}</strong>, {stop.place?.contactName}, <span translate="no">{stop.place?.addressLine1}</span>, {stop.place?.area}
      </span>
      <span className="mt-1 block text-sm text-muted">
        {door.bagNumber ? <strong className="text-ironman-navy">Bag {door.bagNumber}, </strong> : null}
        <span>{door.orderNumber}</span>, <span>{pieces(door.pieces)}</span>
      </span>
      {stop.kind === 'delivery' && stop.state !== 'cancelled' ? <span className="mt-1 block font-bold">{door.due > 0 ? `Money to collect: ${formatBdt(door.due)}` : stop.state === 'done' ? cashText(door) : 'Paid'}</span> : null}
      {stop.kind === 'delivery' && stop.state === 'planned' && !door.canBegin ? <span className="mt-1 block text-sm text-muted">The parcel is still in the shop.</span> : null}
    </>
  )
  const box = 'block w-full px-5 py-4 text-left'
  return onOpen ? (
    <button type="button" onClick={onOpen} className={`${box} active:bg-page`}>
      {content}
    </button>
  ) : (
    <div className={box}>{content}</div>
  )
}
