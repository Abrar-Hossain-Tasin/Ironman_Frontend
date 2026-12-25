'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Dialog, Field, inputStyle, plainButton } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { agoText, momentText } from '@/lib/days'
import { pieces } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt, localPhone } from '@/lib/utils'
import type { LateTap, PhonesResponse } from '@/types'

const card = 'rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft'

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
    }, 'Settled')
  }

  if (!data) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={6} />

  return (
    <div className="space-y-6">
      <section className={card} aria-label="Steps that did not fit">
        <h2 className="text-lg font-bold text-ironman-navy">Steps that did not fit{data.toCheck.length ? ` (${data.toCheck.length})` : ''}</h2>
        <p className="text-sm text-gray-600">
          {data.toCheck.length
            ? 'These were done on a phone without internet. When they came here, the order had changed. Please call the delivery man, put the order right on its page, and write down what came out.'
            : 'Everything that was done without internet has arrived and fits.'}
        </p>
        <ul className="mt-2 divide-y divide-ironman-navy-100">
          {data.toCheck.map((tap) => (
            <li key={tap.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
              <div className="text-sm text-gray-700">
                <p className="text-base font-semibold text-ironman-navy">
                  {actionNames[tap.action]}
                  {tap.orderId ? (
                    <>
                      , <Link href={`/admin/orders/${tap.orderId}`} className="text-ironman-red">{tap.orderNumber}</Link>
                    </>
                  ) : null}
                </p>
                <p>
                  {tap.deliveryMan} on {momentText(tap.doneAt)}, it came here {momentText(tap.receivedAt)}
                </p>
                <p className="mt-1 font-semibold text-ironman-navy">{tap.why === 'stop_was_moved' ? 'The visit belonged to somebody else by then.' : tap.reason}</p>
                <p>{tap.wasDone ? 'The step counts. Only the amounts have to be looked at.' : 'The step does not count, the order is as it was.'}</p>
                <Typed tap={tap} />
              </div>
              <div className="flex flex-wrap gap-2">
                {tap.phone ? (
                  <a href={`tel:${tap.phone}`} className={plainButton}>
                    Call {localPhone(tap.phone)}
                  </a>
                ) : null}
                <button type="button" className={plainButton} aria-label={`Settle: ${actionNames[tap.action]} ${tap.orderNumber ?? ''}`} onClick={() => (setNote(''), setSettling(tap))}>
                  Settle
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={card} aria-label="Phones of the delivery men">
        <h2 className="text-lg font-bold text-ironman-navy">Phones of the delivery men</h2>
        <p className="text-sm text-gray-600">Somebody without internet does not know about changes. Please call before you move a visit of his.</p>
        <ul className="mt-2 divide-y divide-ironman-navy-100">
          {data.phones.map((phone) => (
            <li key={phone.personId} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="text-sm text-gray-700">
                <p className="text-base font-semibold text-ironman-navy">{phone.name}</p>
                <p>
                  {phone.openVisits === 1 ? '1 open visit' : `${phone.openVisits} open visits`}
                  {phone.appVersion ? `, app ${phone.appVersion}` : ''}
                  {phone.toCheck ? <strong className="text-ironman-red">, {phone.toCheck} to settle</strong> : null}
                </p>
              </div>
              <p className="text-right text-sm font-semibold text-ironman-navy">{phone.lastHeardFrom ? `Heard from ${agoText(phone.lastHeardFrom)}` : 'Not signed in with the app yet'}</p>
            </li>
          ))}
        </ul>
      </section>

      {settling ? (
        <Dialog
          title={`${actionNames[settling.action]}, ${settling.orderNumber ?? settling.deliveryMan}`}
          save={busy ? 'Saving…' : 'It is settled'}
          busy={busy}
          onSubmit={(event: FormEvent) => {
            event.preventDefault()
            settle(settling)
          }}
          onClose={() => setSettling(null)}
        >
          <p className="text-sm text-gray-700">This only closes the entry. The order itself is changed on its own page.</p>
          <Field label="What came out">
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
  return parts.length ? <p>He typed: {parts.join(', ')}.</p> : null
}
