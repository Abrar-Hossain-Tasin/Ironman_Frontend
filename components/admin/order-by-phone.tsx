'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { Phone, RotateCcw } from 'lucide-react'
import { ItemLines } from '@/components/orders/item-lines'
import { OrderWizard } from '@/components/orders/order-wizard'
import { Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/ui/status-badge'
import { addressText } from '@/components/customer/address-editor'
import { apiFetch } from '@/lib/api'
import { activeStatuses, pieces, visitInside } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { formatBdt, latinDigits, localPhone, phoneNumber } from '@/lib/utils'
import type { CustomerDetailResponse, CustomerListResponse, OrderResponse } from '@/types'

const card = 'card p-5 sm:p-6'

/** Somebody calls and wants to give clothes: find the person, book, and read the order back. Everything on one page. */
export function OrderByPhone() {
  const asked = useSearchParams().get('customer')
  const [caller, setCaller] = useState<CustomerDetailResponse | null>(null)
  const [booking, setBooking] = useState<{ again: OrderResponse | null } | null>(null)
  const [booked, setBooked] = useState<OrderResponse | null>(null)
  const { run } = useAction()

  function open(id: string) {
    void run(async () => setCaller(await apiFetch<CustomerDetailResponse>(`/admin/customers/${id}`)))
  }

  useEffect(() => {
    if (asked) apiFetch<CustomerDetailResponse>(`/admin/customers/${asked}`).then(setCaller, () => {})
  }, [asked])

  function nextCall() {
    setCaller(null)
    setBooking(null)
    setBooked(null)
  }

  if (booked && caller) return <ReadBack order={booked} caller={caller} onNext={nextCall} />
  if (!caller) return asked ? <DetailSkeleton /> : <FindCaller onFound={open} onOpened={setCaller} />
  return (
    <div className="max-w-3xl space-y-6">
      <section className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold" translate="no">
              {caller.fullName}
            </h2>
            <p className="mt-1">
              {localPhone(caller.phone)}, {caller.orderCount === 0 ? 'no order yet' : caller.orderCount === 1 ? '1 order until now' : `${caller.orderCount} orders until now`}
            </p>
          </div>
          <button type="button" className={plainButton} onClick={nextCall}>
            Another caller
          </button>
        </div>
        {caller.openIssues > 0 ? (
          <p className="note-warn mt-3 text-sm font-bold">This customer is waiting for an answer to a report.</p>
        ) : null}
        <OpenOrders orders={caller.orders} />
      </section>
      {booking ? (
        <OrderWizard
          caller={{ id: caller.id, addresses: caller.addresses, again: booking.again }}
          onBooked={(order) => {
            setBooked(order)
            window.scrollTo({ top: 0 })
          }}
        />
      ) : (
        <WhatToBook caller={caller} onChoose={(again) => setBooking({ again })} />
      )}
    </div>
  )
}

/** The phone number is enough. Who is new needs only a name. */
function FindCaller({ onFound, onOpened }: { onFound: (id: string) => void; onOpened: (caller: CustomerDetailResponse) => void }) {
  const [typed, setTyped] = useState('')
  const [name, setName] = useState('')
  const [found, setFound] = useState<{ for: string; people: CustomerListResponse['content'] } | null>(null)
  const { busy, run } = useAction()
  const phone = phoneNumber(typed)
  const wanted = phone ? localPhone(phone) : typed.trim().length >= 3 && !/^[\d+\s-]+$/.test(latinDigits(typed)) ? typed.trim() : ''

  useEffect(() => {
    if (!wanted) return
    let old = false
    const timer = window.setTimeout(() => {
      apiFetch<CustomerListResponse>(`/admin/customers?size=8&q=${encodeURIComponent(wanted)}`).then(
        (answer) => !old && setFound({ for: wanted, people: answer.content }),
        () => {}
      )
    }, 250)
    return () => {
      old = true
      window.clearTimeout(timer)
    }
  }, [wanted])

  const people = found?.for === wanted ? found.people : null

  function openAccount(event: FormEvent) {
    event.preventDefault()
    void run(async () => onOpened(await apiFetch<CustomerDetailResponse>('/admin/customers', { method: 'POST', body: { fullName: name.trim(), phone } })))
  }

  return (
    <section className={`${card} max-w-3xl`}>
      <Field label="Caller’s phone number or name">
        <span className="relative block">
          <Phone className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden />
          <input className={`${inputStyle} min-h-14 pl-12 text-xl`} value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="01712345678" autoFocus autoComplete="off" />
        </span>
      </Field>
      {people?.length ? (
        <ul className="mt-4 space-y-3">
          {people.map((person) => (
            <li key={person.id}>
              <button type="button" onClick={() => onFound(person.id)} className="option flex w-full flex-wrap items-center justify-between gap-2">
                <strong translate="no">
                  {person.fullName}
                </strong>
                <span className="text-sm text-muted">
                  {localPhone(person.phone)}, {person.orderCount === 1 ? '1 order' : `${person.orderCount} orders`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {people && !people.length && phone ? (
        <form onSubmit={openAccount} className="mt-4 space-y-3">
          <p className="font-bold">This is a new number. What is the caller’s name?</p>
          <Field label="Name">
            <input className={inputStyle} value={name} maxLength={120} onChange={(event) => setName(event.target.value)} required autoFocus />
          </Field>
          <button type="submit" disabled={busy || !name.trim()} className={mainButton}>
            Continue
          </button>
          <p className="text-sm text-muted">No password is needed. The customer can sign up later with this number to use the website or app and will find these orders there.</p>
        </form>
      ) : null}
      {people && !people.length && !phone ? <p className="mt-4">No customer found with this name. Please enter the full phone number.</p> : null}
    </section>
  )
}

/** Many people call only to ask where their clothes are. */
function OpenOrders({ orders }: { orders: OrderResponse[] }) {
  const open = orders.filter((order) => activeStatuses.includes(order.status))
  if (!open.length) return null
  return (
    <div className="mt-4">
      <h3 className="heading">On the way now</h3>
      <ul className="lines mt-2">
        {open.map((order) => (
          <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm text-muted">
            <span>
              <Link href={`/admin/orders/${order.id}`} className="link py-2">
                {order.orderNumber}
              </Link>
              , {pieces(order.pieces)}, return {visitInside(order.delivery)}
            </span>
            <StatusBadge status={order.status} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function WhatToBook({ caller, onChoose }: { caller: CustomerDetailResponse; onChoose: (again: OrderResponse | null) => void }) {
  const last = caller.orders.find((order) => order.status !== 'cancelled')
  return (
    <section className={card}>
      {last ? (
        <>
          <h3 className="heading">The last order</h3>
          <ItemLines items={last.items} />
        </>
      ) : null}
      <div className={last ? 'mt-5 flex flex-wrap gap-3' : undefined}>
        {last ? (
          <button type="button" onClick={() => onChoose(last)} className={mainButton}>
            <RotateCcw className="h-5 w-5" aria-hidden /> Repeat this order
          </button>
        ) : null}
        <button type="button" onClick={() => onChoose(null)} className={last ? plainButton : mainButton}>
          {last ? 'Something else' : 'Choose the clothes'}
        </button>
      </div>
    </section>
  )
}

/** The office reads this to the caller, so that a wrong day or address is heard at once. */
function ReadBack({ order, caller, onNext }: { order: OrderResponse; caller: CustomerDetailResponse; onNext: () => void }) {
  const place = order.pickup.place
  const placeBack = order.delivery.place
  return (
    <section className={`${card} max-w-3xl`} aria-label="Read this to the caller">
      <p className="note-good font-bold">Booked. Please read this to the caller</p>
      <div className="mt-4 space-y-3 text-lg">
        <p translate="no">{caller.fullName}</p>
        <ItemLines items={order.items} />
        <p>
          We collect them <strong>{visitInside(order.pickup)}</strong>
          {place ? `, ${addressText({ ...place, area: place.area })}` : ''}.
        </p>
        <p>
          We return the clothes <strong>{visitInside(order.delivery)}</strong>
          {placeBack && place && placeBack.addressLine1 !== place.addressLine1 ? `, ${addressText({ ...placeBack, area: placeBack.area })}` : ''}.
        </p>
        <p>
          It costs <strong>{formatBdt(order.totalAmount)}</strong>, with pickup and return.
        </p>
        <p>
          The number of the order is <strong>{order.orderNumber}</strong>.
        </p>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={onNext} className={mainButton}>
          Next call
        </button>
        <Link href={`/admin/orders/${order.id}`} className={plainButton}>
          Correct something in the order
        </Link>
      </div>
    </section>
  )
}
