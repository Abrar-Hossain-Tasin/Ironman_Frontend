'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ClaimCard } from '@/components/claims/claim-card'
import { PayCutCard } from '@/components/claims/pay-cut-card'
import { Dialog, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt, localPhone } from '@/lib/utils'
import type { DecisionsResponse } from '@/types/claims'

type Asked = DecisionsResponse['payLater'][number]

/** Everything that only the owner decides, for the phone. What somebody waits for at a door stands first. */
export function Decisions() {
  const [data, setData] = useState<DecisionsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [answering, setAnswering] = useState<{ asked: Asked; allowed: boolean } | null>(null)

  const load = useCallback(async () => {
    try {
      setData(await apiFetch<DecisionsResponse>('/admin/decisions'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The decisions could not be loaded.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 20, !answering)

  if (!data) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={4} />
  const { payLater, claims, cuts } = data
  if (!payLater.length && !claims.length && !cuts.length) return <p className="rounded-lg bg-white p-5 text-lg font-semibold text-ironman-navy shadow-soft">Nothing waits for you.</p>

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {payLater.length ? (
        <section className="space-y-3" aria-label="Pay later">
          <h2 className="text-lg font-bold text-ironman-navy">May they pay later?</h2>
          {payLater.map((asked) => (
            <article key={asked.orderId} className="rounded-lg border border-ironman-navy-100 bg-white p-5 text-gray-700 shadow-soft">
              <p className="text-2xl font-bold text-ironman-navy">{formatBdt(asked.due)}</p>
              <p>
                {asked.customer},{' '}
                <a href={`tel:${asked.phone}`} className="font-semibold text-ironman-red">
                  {localPhone(asked.phone)}
                </a>
                , {asked.orderNumber}
              </p>
              <p className="mt-1">
                {asked.askedBy}: “{asked.question}”, {momentText(asked.askedAt)}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={mainButton} aria-label={`Yes, ${asked.customer} may pay later`} onClick={() => setAnswering({ asked, allowed: true })}>
                  Yes, later
                </button>
                <button type="button" className={plainButton} aria-label={`No, ${asked.customer} pays now`} onClick={() => setAnswering({ asked, allowed: false })}>
                  No, now
                </button>
              </div>
            </article>
          ))}
        </section>
      ) : null}
      {claims.length ? (
        <section className="space-y-3" aria-label="Reports">
          <h2 className="text-lg font-bold text-ironman-navy">Lost, damaged or wrong</h2>
          {claims.map((issue) => <ClaimCard key={issue.id} issue={issue} onChanged={() => void load()} />)}
        </section>
      ) : null}
      {cuts.length ? (
        <section className="space-y-3" aria-label="Cuts from a pay">
          <h2 className="text-lg font-bold text-ironman-navy">Cuts from a pay</h2>
          {cuts.map((cut) => <PayCutCard key={cut.id} cut={cut} onChanged={() => void load()} />)}
        </section>
      ) : null}
      {answering ? <LaterDialog {...answering} onDone={() => (setAnswering(null), void load())} onClose={() => setAnswering(null)} /> : null}
    </div>
  )
}

function LaterDialog({ asked, allowed, onDone, onClose }: { asked: Asked; allowed: boolean; onDone: () => void; onClose: () => void }) {
  // Mostly it is what the other person has said
  const [reason, setReason] = useState(allowed ? asked.question : '')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(`/admin/orders/${asked.orderId}/pay-later`, { method: 'PUT', body: { allowed, reason: reason.trim() } })
      onDone()
    }, `${asked.askedBy} knows it now`)
  }

  return (
    <Dialog title={allowed ? `${asked.customer} pays later` : `${asked.customer} pays now`} save={busy ? 'Saving…' : 'Yes'} busy={busy || !reason.trim()} onSubmit={save} onClose={onClose}>
      <p className="text-gray-700">{allowed ? `The parcel is handed over although ${formatBdt(asked.due)} are open.` : 'The parcel is handed over only for the whole amount.'}</p>
      <ReasonField label="Reason, the office reads it" value={reason} onChange={setReason} often={allowed ? ['A regular customer', 'Pays tomorrow'] : ['Has not paid before', 'Too much money']} />
    </Dialog>
  )
}
