'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Phone, RotateCcw } from 'lucide-react'
import { ItemLines } from '@/components/orders/item-lines'
import { OrderWizard } from '@/components/orders/order-wizard'
import { Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { OrderBadge } from '@/components/ui/status-badge'
import { addressText } from '@/components/customer/address-editor'
import { apiFetch } from '@/lib/api'
import { dropDraft, readDraft } from '@/lib/cart'
import { officeOrderPage } from '@/lib/menu'
import { activeStatuses, pieces, visitInside } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { formatBdt, latinDigits, localPhone, phoneNumber } from '@/lib/utils'
import type { CustomerDetailResponse, CustomerListResponse, MessageResponse, OrderResponse } from '@/types'

const card = 'card p-5 sm:p-6'

/** Somebody calls and wants to give clothes: find the person, book, and read the order back. Everything on one page. */
export function OrderByPhone() {
  const inAddress = useSearchParams().get('customer')
  const [asked, setAsked] = useState(inAddress)
  const [caller, setCaller] = useState<CustomerDetailResponse | null>(null)
  const [booking, setBooking] = useState<{ again: OrderResponse | null } | null>(null)
  const [booked, setBooked] = useState<OrderResponse | null>(null)
  const { run } = useAction()

  /** The caller stands in the address, by a number that says nothing. So the way back from an order finds the same caller again. */
  function take(next: CustomerDetailResponse) {
    setCaller(next)
    window.history.replaceState(null, '', `?customer=${next.id}`)
  }

  function open(id: string) {
    void run(async () => take(await apiFetch<CustomerDetailResponse>(`/admin/customers/${id}`)))
  }

  const nextCall = useCallback(() => {
    setAsked(null)
    setCaller(null)
    setBooking(null)
    setBooked(null)
    window.history.replaceState(null, '', window.location.pathname)
  }, [])

  // The link of the menu on this page means: the next call
  const last = useRef(inAddress)
  useEffect(() => {
    if (last.current && !inAddress) nextCall()
    last.current = inAddress
  }, [inAddress, nextCall])

  useEffect(() => {
    if (asked) apiFetch<CustomerDetailResponse>(`/admin/customers/${asked}`).then(setCaller, nextCall)
  }, [asked, nextCall])

  if (booked && caller) return <ReadBack order={booked} caller={caller} onNext={nextCall} />
  if (!caller) return asked ? <DetailSkeleton /> : <FindCaller onFound={open} onOpened={take} />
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
  const digits = latinDigits(typed).replace(/[\s+-]/g, '')
  const isNumber = /^\d+$/.test(digits)
  // The last four digits are enough to look for somebody
  const wanted = phone ? localPhone(phone) : isNumber ? (digits.length >= 4 ? digits : '') : typed.trim().length >= 3 ? typed.trim() : ''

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
      {people && !people.length && !phone ? <p className="mt-4">{isNumber ? 'No customer has these digits in the phone number.' : 'No customer found with this name.'} Please enter the full phone number.</p> : null}
      {isNumber && !wanted ? <p className="mt-4 text-sm text-muted">Please enter at least 4 digits, for example the last ones.</p> : null}
    </section>
  )
}

/** Many people call only to ask where their clothes are. */
function OpenOrders({ orders }: { orders: OrderResponse[] }) {
  const open = orders.filter((order) => activeStatuses.includes(order.status))
  if (!open.length) return null
  return (
    <div className="mt-4">
      <h3 className="heading">Orders that are not finished</h3>
      <ul className="lines mt-2">
        {open.map((order) => (
          <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm text-muted">
            <span>
              <Link href={officeOrderPage(order.id)} className="link py-2">
                {order.orderNumber}
              </Link>
              , {pieces(order.pieces)}
              {order.pickup.state === 'done' ? null : <span className="block">Pickup: {visitInside(order.pickup)}</span>}
              <span className="block">Return: {visitInside(order.delivery)}</span>
            </span>
            <OrderBadge order={order} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function WhatToBook({ caller, onChoose }: { caller: CustomerDetailResponse; onChoose: (again: OrderResponse | null) => void }) {
  const last = caller.orders.find((order) => order.status !== 'cancelled' && !order.stopped)
  const [left, setLeft] = useState(() => (readDraft(caller.id).lines ?? []).reduce((sum, line) => sum + line.quantity, 0))
  // Everything else would throw it away without a word. So first the caller says what happens with it
  if (left > 0) {
    return (
      <section className={card}>
        <div className="note-warn" role="status">
          <p className="font-bold">{`A booking with ${pieces(left)} was begun for this caller and not finished.`}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={() => onChoose(null)} className={mainButton}>
              Go on with it
            </button>
            <button
              type="button"
              onClick={() => {
                dropDraft()
                setLeft(0)
              }}
              className={plainButton}
            >
              Throw it away
            </button>
          </div>
        </div>
      </section>
    )
  }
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
        <button
          type="button"
          onClick={() => {
            dropDraft()
            onChoose(null)
          }}
          className={last ? plainButton : mainButton}
        >
          {last ? 'Something else' : 'Choose the clothes'}
        </button>
      </div>
    </section>
  )
}

/** Whether the caller gets a copy, and how. Without one the office reads more slowly. */
function CopyNote({ orderId }: { orderId: string }) {
  const [ways, setWays] = useState<MessageResponse[] | null>(null)
  useEffect(() => {
    apiFetch<MessageResponse[]>(`/admin/orders/${orderId}/messages`).then((all) => setWays(all.filter((one) => one.role === 'customer')), () => {})
  }, [orderId])
  if (!ways) return null
  const way = (['push', 'sms', 'email'] as const).find((one) => ways.some((message) => message.way === one))
  return way ? (
    <p className="note-good mt-4">{way === 'push' ? 'The caller gets a copy in the app.' : way === 'sms' ? 'The caller gets a copy as an SMS.' : 'The caller gets a copy by email.'}</p>
  ) : (
    <p className="note-warn mt-4 font-bold">The caller gets no copy. Please let them write down the number of the order and both times.</p>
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
      <CopyNote orderId={order.id} />
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={onNext} className={mainButton}>
          Next call
        </button>
        <Link href={officeOrderPage(order.id)} className={plainButton}>
          Correct something in the order
        </Link>
      </div>
    </section>
  )
}
