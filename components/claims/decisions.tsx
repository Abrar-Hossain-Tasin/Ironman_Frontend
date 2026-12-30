'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { AdminProblems } from '@/components/admin/admin-problems'
import { ClaimCard } from '@/components/claims/claim-card'
import { PayCutCard } from '@/components/claims/pay-cut-card'
import { TakeOff } from '@/components/money/take-off'
import { Dialog, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { ShownOrder } from '@/components/ui/shown-order'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { momentText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt, localPhone } from '@/lib/utils'
import type { DecisionsResponse } from '@/types/claims'
import type { CashMan } from '@/types/money'

type Asked = DecisionsResponse['payLater'][number]

/** Everything that only the owner decides, for the phone. What somebody waits for at a door stands first. */
export function Decisions() {
  const [data, setData] = useState<DecisionsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const seesProblems = useRight('PROBLEMS')
  const [answering, setAnswering] = useState<{ asked: Asked; allowed: boolean } | null>(null)

  const [clearing, setClearing] = useState<CashMan | null>(null)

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
  useRefresh(load, 20, !answering && !clearing)

  if (!data) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={4} />
  const { payLater, claims, cuts, cash } = data

  return (
    <div className="max-w-3xl space-y-6">
      <ShownOrder list={data} />
      {payLater.length || claims.length || cuts.length || cash.length ? null : <p className="card p-5 text-lg font-bold">There is nothing waiting for your decision.</p>}
      {payLater.length ? (
        <section className="space-y-4" aria-label="Pay later">
          <h2 className="heading">May they pay later?</h2>
          {payLater.map((asked) => (
            <article key={asked.orderId} data-order={asked.orderId} className="card p-5 sm:p-6">
              <p className="text-2xl font-bold">{formatBdt(asked.due)}</p>
              <p>
                {asked.customer},{' '}
                <a href={`tel:${asked.phone}`} className="link">
                  {localPhone(asked.phone)}
                </a>
                , {asked.orderNumber}
              </p>
              <p className="mt-1">
                {asked.askedBy}: “{asked.question}”, {momentText(asked.askedAt)}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" className={mainButton} aria-label={`Yes, later: ${asked.customer}`} onClick={() => setAnswering({ asked, allowed: true })}>
                  Yes, later
                </button>
                <button type="button" className={plainButton} aria-label={`No, now: ${asked.customer}`} onClick={() => setAnswering({ asked, allowed: false })}>
                  No, now
                </button>
              </div>
            </article>
          ))}
        </section>
      ) : null}
      {claims.length ? (
        <section className="space-y-4" aria-label="Reports">
          <h2 className="heading">Lost, damaged or wrong</h2>
          {claims.map((issue) => <ClaimCard key={issue.id} issue={issue} all={claims} onChanged={() => void load()} />)}
        </section>
      ) : null}
      {cuts.length ? (
        <section className="space-y-4" aria-label="Cuts from a pay">
          <h2 className="heading">Cuts from a pay</h2>
          {cuts.map((cut) => <PayCutCard key={cut.id} cut={cut} onChanged={() => void load()} />)}
        </section>
      ) : null}
      {cash.length ? (
        <section className="space-y-4" aria-label="Missing cash">
          <h2 className="heading">Missing cash</h2>
          <ul className="card lines px-5 py-1 sm:px-6">
            {cash.map((man) => (
              <li key={man.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="text-2xl font-bold text-bad">{formatBdt(man.before)}</p>
                  <p>{`This did not come with the envelopes of ${man.name}.`}</p>
                </div>
                <button type="button" className={plainButton} aria-label={`Clear the amount for ${man.name}`} onClick={() => setClearing(man)}>
                  Clear the amount
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {seesProblems ? <AdminProblems below /> : null}
      {clearing ? <TakeOff man={clearing} onDone={() => (setClearing(null), void load())} onClose={() => setClearing(null)} /> : null}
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
      <p>{allowed ? `The parcel is handed over although ${formatBdt(asked.due)} are open.` : 'The parcel is handed over only against full payment.'}</p>
      <ReasonField label="Reason (visible to the office)" value={reason} onChange={setReason} often={allowed ? ['A regular customer', 'Pays tomorrow'] : ['Has not paid before', 'Too much money']} />
    </Dialog>
  )
}
