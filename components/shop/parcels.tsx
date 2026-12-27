'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { SameDayMark } from '@/components/orders/same-day'
import { SendBack } from '@/components/shop/send-back'
import { Dialog, Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { pieces, visitText } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt } from '@/lib/utils'
import type { ParcelResponse, ShopOrder } from '@/types'

/** Packed parcels, by the delivery man who takes them. Both read the number and the amount before it changes hands. */
export function Parcels() {
  const [parcels, setParcels] = useState<ParcelResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [chosen, setChosen] = useState<ParcelResponse | null>(null)
  const [opened, setOpened] = useState<ShopOrder | null>(null)
  const { run } = useAction()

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
  const waiting = parcels.filter((parcel) => !parcel.out && !canLeave.includes(parcel))
  const out = parcels.filter((parcel) => parcel.out)

  return (
    <section aria-label="Parcels" className="space-y-6">
      {parcels.length === 0 ? <p className="card p-5 font-bold">No parcel is ready.</p> : null}
      {byMan(canLeave).map(([man, his]) => (
        <Group key={man} title={`For ${man}, ${his.length} ${his.length === 1 ? 'parcel' : 'parcels'}`} parcels={his} button="Give" onChoose={setChosen} onBad={open} />
      ))}
      {byMan(out).map(([man, his]) => (
        <Group key={man} title={`With ${man}, ${his.length} ${his.length === 1 ? 'parcel' : 'parcels'}`} parcels={his} button="Is back" onChoose={setChosen} />
      ))}
      {waiting.length ? <Group title="Stay here for now" parcels={waiting} onBad={open} /> : null}
      {opened ? <SendBack order={opened} onDone={load} onClose={() => setOpened(null)} /> : null}
      {chosen ? <ChangeHands parcel={chosen} onDone={load} onClose={() => setChosen(null)} /> : null}
    </section>
  )
}

function byMan(parcels: ParcelResponse[]) {
  const groups = new Map<string, ParcelResponse[]>()
  parcels.forEach((parcel) => groups.set(parcel.deliveryMan ?? '', [...(groups.get(parcel.deliveryMan ?? '') ?? []), parcel]))
  return [...groups]
}

type GroupProps = { title: string; parcels: ParcelResponse[]; button?: string; onChoose?: (parcel: ParcelResponse) => void; onBad?: (parcel: ParcelResponse) => void }

function Group({ title, parcels, button, onChoose, onBad }: GroupProps) {
  return (
    <section className="card p-5" aria-label={title}>
      <h2 className="heading">{title}</h2>
      <ul className="lines mt-1">
        {parcels.map((parcel) => (
          <li key={parcel.orderId} className="flex items-center justify-between gap-3 py-3">
            <div>
              <p aria-label={parcel.orderNumber}>
                <span className="text-sm">{parcel.orderNumber.slice(0, -4)}</span>
                <span className="text-2xl font-bold">{parcel.orderNumber.slice(-4)}</span>
              </p>
              <p className="text-sm text-muted">
                {pieces(parcel.pieces)}, {visitText(parcel)}
              </p>
              <p className="font-bold">
                {parcel.due > 0 ? `Due ${formatBdt(parcel.due)}` : 'Paid'}
                {parcel.payLater && parcel.due > 0 ? ', may pay later' : ''}
              </p>
              {parcel.sameDay ? <SameDayMark /> : null}
              {!parcel.out && (parcel.needsNewTime || !parcel.deliveryMan) ? (
                <Badge label={parcel.needsNewTime ? 'The customer chooses a new time' : 'No delivery man yet'} tone="yellow" className="mt-1 whitespace-normal" />
              ) : null}
              {parcel.out && parcel.needsNewTime ? <Badge label="Has to come back" tone="red" className="mt-1" /> : null}
              {onBad ? (
                <button type="button" className="btn-text" aria-label={`One is not good: ${parcel.orderNumber}`} onClick={() => onBad(parcel)}>
                  One is not good
                </button>
              ) : null}
            </div>
            {button && onChoose ? (
              <button type="button" className={`${button === 'Give' ? mainButton : plainButton} flex-none`} aria-label={`${button}: ${parcel.orderNumber}`} onClick={() => onChoose(parcel)}>
                {button}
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
  const [bagCount, setBagCount] = useState(wentOut)
  const [isSure, setIsSure] = useState(false)
  const { busy, run } = useAction()
  const name = parcel.deliveryMan
  const isFewer = parcel.out && bagCount < wentOut

  function save(event: FormEvent) {
    event.preventDefault()
    if (isFewer && !isSure) {
      setIsSure(true)
      return
    }
    void run(
      async () => {
        try {
          await apiFetch(`/shop/orders/${parcel.orderId}/${parcel.out ? 'take-back' : 'hand-out'}`, { method: 'POST', body: parcel.out ? { bagCount, fewer: isFewer } : { due: parcel.due, bagCount } })
        } finally {
          await onDone()
          onClose()
        }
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
      </div>
      {parcel.out ? null : <p>Read the number and the amount to each other. {parcel.due > 0 ? 'This is what the customer has to pay at the door.' : ''}</p>}
      {parcel.out ? <p className="font-bold">{wentOut === 1 ? 'One bag' : `${wentOut} bags`} went out with {name}.</p> : null}
      <Field label={parcel.out ? 'So many bags came back' : 'Bags'}>
        <select
          className={`${inputStyle} text-lg`}
          value={bagCount}
          onChange={(event) => {
            setBagCount(Number(event.target.value))
            setIsSure(false)
          }}
        >
          {Array.from({ length: parcel.out ? wentOut : 10 }, (_, index) => (
            <option key={index} value={index + 1}>
              {index + 1}
            </option>
          ))}
        </select>
      </Field>
      {isFewer && isSure ? (
        <p role="alert" className="note-bad font-bold">
          {bagCount} of {wentOut} bags. Please ask {name} where the rest is. If you go on, the office and the owner get a message at once.
        </p>
      ) : null}
    </Dialog>
  )
}
