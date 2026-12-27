'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { IroningCounts } from '@/components/shop/ironing-counts'
import { Choice } from '@/components/ui/choice'
import { DateInput } from '@/components/ui/date-input'
import { Dialog, Field, inputStyle, plainButton, ReasonField } from '@/components/ui/form'
import { AmountInput } from '@/components/ui/amount-input'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { dayOf, dayText, momentText, today } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
import type { IroningRate } from '@/types'

/** What every ironer has done and gets, and the rates behind it. */
export function AdminIroning() {
  const seesPay = useRight('SEE_PAY')
  const setsRates = useRight('IRONING_RATES')
  const [rates, setRates] = useState<IroningRate[] | null>(null)
  const [changing, setChanging] = useState<IroningRate | null>(null)
  const [version, setVersion] = useState(0)

  const load = useCallback(async () => {
    setRates(await apiFetch<IroningRate[]>('/admin/ironing-rates').catch(() => []))
  }, [])
  useEffect(() => {
    if (seesPay) void load()
  }, [load, seesPay])

  const missing = rates?.filter((rate) => rate.rate === null).length ?? 0

  if (!seesPay) return <IroningCounts />
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <IroningCounts key={version} />
      <section aria-label="Rates" className="card p-5 sm:p-6">
        <h2 className="heading">Rates per piece</h2>
        <p className="text-sm text-muted">
          What an ironer gets for one good piece. A new rate counts from now on, and what was ironed before keeps the old one.{setsRates ? '' : ' Only the owner can change them.'}
        </p>
        {missing ? <p className="mt-2 font-bold text-warn">{missing} cloth types have no rate yet.</p> : null}
        {!rates ? <TableSkeleton rows={5} /> : null}
        <ul className="lines mt-2">
          {rates?.map((rate) => (
            <li key={rate.clothingTypeId} className="py-2">
              <div className="flex items-center justify-between gap-3">
                <span className="font-bold text-ironman-navy">{rate.clothing}</span>
                <span className="flex items-center gap-3">
                  <strong className={rate.rate === null ? 'text-warn' : 'text-ironman-navy'}>{rate.rate === null ? 'No rate' : formatBdt(rate.rate)}</strong>
                  {setsRates ? (
                    <button type="button" className={plainButton} aria-label={`Change the rate: ${rate.clothing}`} onClick={() => setChanging(rate)}>
                      Change
                    </button>
                  ) : null}
                </span>
              </div>
              {rate.before.map((old) => (
                <p key={old.from} className="mt-1 text-sm text-muted">
                  {old.until ? `${formatBdt(old.rate)} from ${dayText(dayOf(old.from), false)} to ${dayText(dayOf(old.until), false)}` : `Since ${dayText(dayOf(old.from), false)}`}: “{old.reason}”, {old.setBy}
                </p>
              ))}
            </li>
          ))}
        </ul>
      </section>
      {changing ? (
        <ChangeRate
          rate={changing}
          onSaved={(next) => {
            setRates(next)
            setVersion(version + 1)
          }}
          onClose={() => setChanging(null)}
        />
      ) : null}
    </div>
  )
}

function ChangeRate({ rate, onSaved, onClose }: { rate: IroningRate; onSaved: (rates: IroningRate[]) => void; onClose: () => void }) {
  const isFirst = rate.rate === null
  const begins = rate.before.at(-1)?.from
  const [when, setWhen] = useState<'now' | 'gap'>('now')
  const isPast = isFirst || when === 'gap'
  const [amount, setAmount] = useState('')
  const [from, setFrom] = useState(() => `${today().slice(0, 8)}01`)
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onSaved(await apiFetch<IroningRate[]>(`/admin/ironing-rates/${rate.clothingTypeId}`, { method: 'PUT', body: { rate: Number(amount), from: isPast ? from : null, reason: reason.trim() } }))
      onClose()
    }, 'Saved')
  }

  return (
    <Dialog title={`${rate.clothing}: pay for one piece`} save={busy ? 'Saving…' : 'Save'} busy={busy || !amount || !reason.trim()} onSubmit={save} onClose={onClose}>
      <p className="text-sm text-muted">{isFirst ? 'No rate has been set yet. The first rate can also apply to past days.' : `Current rate: ${formatBdt(rate.rate ?? 0)}. Items already ironed keep this rate.`}</p>
      <Field label="Rate per piece, in taka">
        <AmountInput className={inputStyle} min={0.5} value={amount} onChange={(event) => setAmount(event.target.value)} autoFocus />
      </Field>
      {!isFirst && begins ? <Choice label="Applies to which work?" options={[['now', 'From now on'], ['gap', `Work before ${momentText(begins)} without a rate`]]} chosen={[when]} onChoose={setWhen} /> : null}
      {isPast ? (
        <Field label="Effective from">
          <DateInput className="mt-1.5" max={when === 'gap' && begins ? dayOf(begins) : today()} value={from} onChange={(event) => setFrom(event.target.value)} required />
        </Field>
      ) : null}
      <ReasonField value={reason} onChange={setReason} often={isFirst ? ['First rate'] : ['New rate agreed', 'Entered by mistake']} />
    </Dialog>
  )
}
