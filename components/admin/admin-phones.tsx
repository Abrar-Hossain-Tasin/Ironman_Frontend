'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Dialog, Field, inputStyle, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { ShownOrder } from '@/components/ui/shown-order'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { agoText, momentText } from '@/lib/days'
import { officeOrderPage } from '@/lib/menu'
import { pieces } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt, localPhone } from '@/lib/utils'
import type { LateTap, PhonesResponse } from '@/types'

const card = 'card p-5 sm:p-6'

const actionNames: Record<LateTap['action'], string> = {
  on_my_way: 'On my way',
  arrived: 'I am here',
  nobody_home: 'Nobody is home',
  door_count: 'Clothes collected',
  handover: 'Parcel handed over',
  not_paid: 'Not paid, parcel back'
}

/** What the delivery men did without internet and did not fit, and when each phone was last heard from. */
export function AdminPhones() {
  const [data, setData] = useState<PhonesResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [settling, setSettling] = useState<LateTap | null>(null)
  const [note, setNote] = useState('')
  const { busy, run } = useAction()

  const load = useCallback(async () => {
    try {
      setData(await apiFetch<PhonesResponse>('/admin/phones'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The phones could not be loaded.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30)

  function settle(tap: LateTap) {
    void run(async () => {
      try {
        await apiFetch(`/admin/phones/taps/${tap.id}/settle`, { method: 'PUT', body: { reason: note.trim() } })
        setSettling(null)
      } finally {
        await load()
      }
    }, 'Resolved')
  }

  if (!data) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={6} />

  return (
    <div className="space-y-6">
      <ShownOrder list={data} />
      <section className={card} aria-label="Offline entries to review">
        <h2 className="heading">Offline entries to review{data.toCheck.length ? ` (${data.toCheck.length})` : ''}</h2>
        <p className="text-sm text-muted">
          {data.toCheck.length
            ? 'These entries were made on a phone without internet, and the order had changed by the time they arrived. Please call the delivery man, correct the order on its page and record the outcome.'
            : 'All offline entries have arrived and match their orders.'}
        </p>
        <ul className="lines mt-2">
          {data.toCheck.map((tap) => (
            <li key={tap.id} data-order={tap.orderId} className="flex flex-wrap items-start justify-between gap-3 py-4">
              <div className="text-sm text-muted">
                <p className="text-base font-bold">
                  {actionNames[tap.action]}
                  {tap.orderId ? (
                    <>
                      , <Link href={officeOrderPage(tap.orderId)} className="link">{tap.orderNumber}</Link>
                    </>
                  ) : null}
                </p>
                <p>
                  {tap.deliveryMan} on {momentText(tap.doneAt)}, it came here {momentText(tap.receivedAt)}
                </p>
                <p className="mt-1 font-bold">{tap.why === 'stop_was_moved' ? 'The visit had been reassigned by then.' : tap.reason}</p>
                <p>{tap.wasDone ? 'The entry was accepted. Only the amounts need to be reviewed.' : 'The entry was not accepted and the order is unchanged.'}</p>
                <Typed tap={tap} />
              </div>
              <div className="flex flex-wrap gap-3">
                {tap.phone ? (
                  <a href={`tel:${tap.phone}`} className={plainButton}>
                    Call {localPhone(tap.phone)}
                  </a>
                ) : null}
                <button type="button" className={plainButton} aria-label={`Resolve: ${actionNames[tap.action]} ${tap.orderNumber ?? ''}`} onClick={() => (setNote(''), setSettling(tap))}>
                  Resolve
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={card} aria-label="Delivery men’s phones">
        <h2 className="heading">Delivery men’s phones</h2>
        <p className="text-sm text-muted">A delivery man without internet does not see changes. Please call him before moving one of his visits.</p>
        <ul className="lines mt-2">
          {data.phones.map((phone) => (
            <li key={phone.personId} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="text-sm text-muted">
                <p className="text-base font-bold">{phone.name}</p>
                <p>
                  {phone.openVisits === 1 ? '1 open visit' : `${phone.openVisits} open visits`}
                  {phone.appVersion ? `, app ${phone.appVersion}` : ''}
                  {phone.toCheck ? <strong className="text-bad">, {phone.toCheck} to resolve</strong> : null}
                </p>
              </div>
              <p className="text-right text-sm font-bold">{phone.lastHeardFrom ? `Last contact ${agoText(phone.lastHeardFrom)}` : 'Not signed in with the app yet'}</p>
            </li>
          ))}
        </ul>
      </section>

      {settling ? (
        <Dialog
          title={`${actionNames[settling.action]}, ${settling.orderNumber ?? settling.deliveryMan}`}
          save={busy ? 'Saving…' : 'Resolved'}
          busy={busy}
          onSubmit={(event: FormEvent) => {
            event.preventDefault()
            settle(settling)
          }}
          onClose={() => setSettling(null)}
        >
          <p className="text-sm text-muted">This only closes the entry. Any change to the order is made on its own page.</p>
          <Field label="Outcome">
            <input className={inputStyle} required maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
          </Field>
        </Dialog>
      ) : null}
    </div>
  )
}

/** What the phone had sent, as far as somebody needs it to put things right. */
function Typed({ tap }: { tap: LateTap }) {
  const { typed } = tap
  const count = (typed.lines ?? []).concat(typed.more ?? []).reduce((sum, line) => sum + line.quantity, 0)
  const parts = [
    count ? pieces(count) : null,
    typed.bagNumber ? `bag ${typed.bagNumber}` : null,
    typed.total ? `total ${formatBdt(Number(typed.total))}` : null,
    Number(typed.cash) > 0 ? `${formatBdt(Number(typed.cash))} in cash` : null,
    Number(typed.bkash) > 0 ? `${formatBdt(Number(typed.bkash))} with bKash ${typed.transactionId}` : null,
    typed.agreedName ? `${typed.agreedName} said yes` : null,
    typed.receivedBy ? `given to ${typed.receivedBy}` : null
  ].filter(Boolean)
  return parts.length ? <p>Entered: {parts.join(', ')}.</p> : null
}
