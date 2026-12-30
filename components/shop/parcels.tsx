'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { SameDayMark } from '@/components/orders/same-day'
import { SendBack } from '@/components/shop/send-back'
import { WrongTaps } from '@/components/shop/wrong-taps'
import { Dialog, mainButton, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { Sure } from '@/components/ui/sure'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { dayText, today } from '@/lib/days'
import { pieces, visitText } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { cn, formatBdt } from '@/lib/utils'
import type { ParcelResponse, ShopOrder } from '@/types'

/** Packed parcels, by the delivery man who takes them. Both read the number and the amount before it changes hands. */
export function Parcels() {
  const [parcels, setParcels] = useState<ParcelResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [chosen, setChosen] = useState<ParcelResponse | null>(null)
  const [opened, setOpened] = useState<ShopOrder | null>(null)
  const { run } = useAction()
  // After a refusal the list is loaded again, and the open box shows the new amount. What somebody else has given or taken back
  // meanwhile is no longer the question of this box, so it stays as it was
  const now = parcels?.find((parcel) => parcel.orderId === chosen?.orderId && parcel.out === chosen.out) ?? chosen

  const load = useCallback(async () => {
    try {
      setParcels(await apiFetch<ParcelResponse[]>('/shop/parcels'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The parcels could not be loaded.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 20, !chosen && !opened)

  if (!parcels) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={4} />

  // Somebody sees a crease in the packed parcel
  const open = (parcel: ParcelResponse) => void run(async () => setOpened(await apiFetch<ShopOrder>(`/shop/orders/${parcel.orderId}`)))
  const canLeave = parcels.filter((parcel) => !parcel.out && !parcel.needsNewTime && parcel.deliveryMan)
  // Packed early. Given out today it would lie on a bike for days
  const isLater = (parcel: ParcelResponse) => parcel.day > today()
  const waiting = parcels.filter((parcel) => !parcel.out && !canLeave.includes(parcel))
  const out = parcels.filter((parcel) => parcel.out)

  return (
    <section aria-label="Parcels" className="space-y-6">
      <WrongTaps kind="sentBack" fresh={parcels} onDone={load} />
      {parcels.length === 0 ? <p className="card p-5 font-bold">No parcel is ready.</p> : null}
      {/* What was given stays at its place, so the next tap does not meet another parcel */}
      {byMan([...canLeave.filter((parcel) => !isLater(parcel)), ...out]).map(([man, his]) => (
        <Group key={man} title={`${man}: ${his.length === 1 ? '1 parcel' : `${his.length} parcels`}`} parcels={his} onChoose={setChosen} onBad={open} />
      ))}
      {canLeave.some(isLater) ? <Group title="For another day" parcels={canLeave.filter(isLater).sort((one, other) => `${one.day} ${one.startsAt}`.localeCompare(`${other.day} ${other.startsAt}`))} onChoose={setChosen} onBad={open} /> : null}
      {waiting.length ? <Group title="Stay here for now" parcels={waiting} onBad={open} /> : null}
      {opened ? <SendBack order={opened} onDone={load} onClose={() => setOpened(null)} /> : null}
      {now ? <ChangeHands parcel={now} onDone={load} onClose={() => setChosen(null)} /> : null}
    </section>
  )
}

function byMan(parcels: ParcelResponse[]) {
  const groups = new Map<string, ParcelResponse[]>()
  parcels.forEach((parcel) => groups.set(parcel.deliveryMan ?? '', [...(groups.get(parcel.deliveryMan ?? '') ?? []), parcel]))
  groups.forEach((his) => his.sort((one, other) => one.orderNumber.localeCompare(other.orderNumber)))
  return [...groups].sort(([one], [other]) => one.localeCompare(other))
}

/** Before it goes out, not at the door: the packer and the delivery man both read it. */
function MissingFrom({ parcel, className }: { parcel: ParcelResponse; className?: string }) {
  const { missing } = parcel
  if (!missing.length) return null
  return (
    <p className={cn('font-bold text-bad', className)}>
      <span>{missing.length === 1 ? '1 piece is missing' : `${missing.length} pieces are missing`}</span>
      {missing.map((one, index) => (
        <span key={index} className="block text-sm">
          {one.tag ? `Tag ${one.tag}, ${one.clothing}` : one.clothing}
        </span>
      ))}
    </p>
  )
}

type GroupProps = {
  title: string
  parcels: ParcelResponse[]
  onChoose?: (parcel: ParcelResponse) => void
  onBad?: (parcel: ParcelResponse) => void
}

function Group({ title, parcels, onChoose, onBad }: GroupProps) {
  return (
    <section className="card p-5" aria-label={title}>
      <h2 className="heading">{title}</h2>
      <ul className="lines mt-1">
        {parcels.map((parcel) => (
          <li key={parcel.orderId} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p aria-label={parcel.orderNumber}>
                <span className="text-sm">{parcel.orderNumber.slice(0, -4)}</span>
                <span className="text-2xl font-bold">{parcel.orderNumber.slice(-4)}</span>
              </p>
              <p className="text-sm text-muted">
                {pieces(parcel.pieces)}, {visitText(parcel)}
              </p>
              <MissingFrom parcel={parcel} />
              {parcel.out && parcel.bagCount ? <p className="text-sm font-bold text-good">{parcel.bagCount === 1 ? 'One bag went out' : `${parcel.bagCount} bags went out`}</p> : null}
              <p className="font-bold">
                {parcel.due > 0 ? `Due ${formatBdt(parcel.due)}` : 'Paid'}
                {parcel.payLater && parcel.due > 0 ? ', may pay later' : ''}
              </p>
              {parcel.sameDay ? <SameDayMark /> : null}
              {!parcel.out && (parcel.needsNewTime || !parcel.deliveryMan) ? (
                <Badge label={parcel.needsNewTime ? 'The customer chooses a new time' : 'No delivery man yet'} tone="yellow" className="mt-1 whitespace-normal" />
              ) : null}
              {parcel.out && parcel.needsNewTime ? <Badge label="Has to come back" tone="red" className="mt-1" /> : null}
              {onBad && !parcel.out ? (
                <button type="button" className={`${plainButton} mt-2`} aria-label={`Send one piece back: ${parcel.orderNumber}`} onClick={() => onBad(parcel)}>
                  Send one piece back
                </button>
              ) : null}
            </div>
            {onChoose ? (
              <button
                type="button"
                className={`${parcel.out ? plainButton : mainButton} flex-none`}
                aria-label={`${parcel.out ? 'Take the bags back' : 'Hand it out'}: ${parcel.orderNumber}`}
                onClick={() => onChoose(parcel)}
              >
                {parcel.out ? 'Take the bags back' : 'Hand it out'}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The question before a parcel leaves, and when it comes back. */
function ChangeHands({ parcel, onDone, onClose }: { parcel: ParcelResponse; onDone: () => Promise<void>; onClose: () => void }) {
  const wentOut = parcel.bagCount ?? 1
  // Nobody has counted them for this parcel yet, so nothing is chosen
  const [bagCount, setBagCount] = useState(parcel.out ? wentOut : 0)
  const [isSure, setIsSure] = useState(false)
  const [isAsked, setIsAsked] = useState(false)
  const { busy, run } = useAction()
  const name = parcel.deliveryMan
  const isFewer = parcel.out && bagCount < wentOut

  function save(event: FormEvent) {
    event.preventDefault()
    if (!bagCount) {
      setIsAsked(true)
      return
    }
    if (isFewer && !isSure) {
      setIsSure(true)
      return
    }
    void run(
      async () => {
        try {
          await apiFetch(`/shop/orders/${parcel.orderId}/${parcel.out ? 'take-back' : 'hand-out'}`, {
            method: 'POST',
            body: parcel.out ? { bagCount, fewer: isFewer } : { due: parcel.due, bagCount }
          })
        } finally {
          await onDone()
        }
        // Only when it has worked. Otherwise the box stays open and says why
        onClose()
      },
      parcel.out ? 'The parcel is in the shop again' : `The parcel is with ${name} now`
    )
  }

  return (
    <Dialog
      title={parcel.out ? `Back from ${name}` : `Give to ${name}`}
      save={busy ? 'Saving…' : isFewer && isSure ? 'A bag is missing' : parcel.out ? 'I have it' : `${name} has checked both`}
      busy={busy}
      onSubmit={save}
      onClose={onClose}
    >
      <div className="text-center">
        <p className="text-sm">{parcel.orderNumber.slice(0, -4)}</p>
        <p className="text-5xl font-bold">{parcel.orderNumber.slice(-4)}</p>
        {parcel.out ? null : <p className="mt-3 text-4xl font-bold">{parcel.due > 0 ? formatBdt(parcel.due) : 'Paid'}</p>}
        <p className="mt-2 text-lg">{pieces(parcel.pieces)}</p>
        {parcel.out ? null : <p className="text-lg font-bold">{visitText(parcel)}</p>}
        {!parcel.out && parcel.day > today() ? <p className="note-bad mt-2 font-bold">{`This one is not for today. It goes out on ${dayText(parcel.day)}.`}</p> : null}
        {parcel.out ? null : <MissingFrom parcel={parcel} className="note-bad mt-2" />}
      </div>
      {parcel.out ? null : <p>Read the number and the amount to each other. {parcel.due > 0 ? 'This is what the customer has to pay at the door.' : ''}</p>}
      {parcel.out ? (
        <p className="font-bold">
          {wentOut === 1 ? 'One bag' : `${wentOut} bags`} went out with {name}.
        </p>
      ) : null}
      <fieldset>
        <legend className="mb-2 font-bold">{parcel.out ? 'So many bags came back' : 'Bags'}</legend>
        {/* One tap for each number. Nothing is chosen for the packer */}
        <div className="grid grid-cols-5 gap-2">
          {Array.from(
            {
              length: parcel.out ? wentOut : Math.max(1, Math.min(10, parcel.pieces))
            },
            (_, index) => (
              <button
                key={index}
                type="button"
                aria-pressed={bagCount === index + 1}
                className="btn-plain min-h-14 px-0 text-xl"
                onClick={() => {
                  setBagCount(index + 1)
                  setIsSure(false)
                  setIsAsked(false)
                }}
              >
                {index + 1}
              </button>
            )
          )}
        </div>
        {isAsked ? (
          <p role="alert" className="mt-2 font-bold text-bad">
            Please choose how many bags.
          </p>
        ) : null}
      </fieldset>
      {!parcel.out && parcel.day > today() ? <Sure>Yes, it goes out today already.</Sure> : null}
      {isFewer && isSure ? (
        <p role="alert" className="note-bad font-bold">
          {bagCount} of {wentOut} bags. Please ask {name} where the rest is. If you go on, the office and the owner get a message at once.
        </p>
      ) : null}
    </Dialog>
  )
}
