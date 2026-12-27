'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { GiveBack } from '@/components/money/give-back'
import { StrikeOut } from '@/components/money/strike-out'
import { AmountInput } from '@/components/ui/amount-input'
import { Dialog, Field, inputStyle, plainButton, ReasonField } from '@/components/ui/form'
import { Badge } from '@/components/ui/status-badge'
import { Sure } from '@/components/ui/sure'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { dayText, momentText } from '@/lib/days'
import { creditStates } from '@/lib/money'
import { useAction } from '@/lib/use-action'
import { cn, formatBdt } from '@/lib/utils'
import type { OrderResponse } from '@/types'
import type { BackResponse } from '@/types/money'

/** What went back to the customer for this order, and credits for the next one. The office writes both down here. */
export function MoneyBack({ order, onChanged }: { order: OrderResponse; onChanged?: (order: OrderResponse) => void }) {
  const givesBack = useRight('REFUNDS')
  const givesCredit = useRight('CREDITS')
  const [back, setBack] = useState<BackResponse>({ refunds: [], credits: [], creditLimit: null })
  const [open, setOpen] = useState<'refund' | 'credit' | { what: string; path: string; text: string } | null>(null)
  const tooMuch = -order.money.due

  const load = useCallback(async () => {
    await apiFetch<BackResponse>(`/orders/${order.id}/refunds`).then(setBack, () => {})
  }, [order])
  useEffect(() => {
    void load()
  }, [load])

  async function done() {
    setOpen(null)
    if (onChanged) onChanged(await apiFetch<OrderResponse>(`/orders/${order.id}`))
    await load()
  }

  const refundButton = givesBack && tooMuch > 0
  if (!back.refunds.length && !back.credits.length && !refundButton && !givesCredit) return null

  return (
    <div className="mt-4 border-t border-line pt-3" role="group" aria-label="Refunds and credits">
      {back.refunds.length || back.credits.length ? (
        <ul className="lines text-sm text-muted">
          {back.refunds.map((one) => (
            <li key={one.id} className="flex flex-wrap items-start justify-between gap-3 py-2">
              <div>
                <p className={cn('font-bold text-ironman-navy', one.struck && 'line-through')}>
                  {formatBdt(one.amount)} given back {one.method === 'bkash' ? `with bKash, ${one.proof}` : `in cash, signed by ${one.proof}`}
                </p>
                <p>
                  {momentText(one.at)}: “{one.reason}”{givesCredit && one.paidBy ? `, ${one.paidBy}` : ''}
                </p>
                {one.struck ? <p className="font-bold">Does not count: “{one.struck}”</p> : null}
              </div>
              {givesBack && !one.struck ? (
                <button type="button" className={plainButton} aria-label={`Strike out the refund of ${formatBdt(one.amount)}`} onClick={() => setOpen({ what: `${formatBdt(one.amount)} given back`, path: `/admin/refunds/${one.id}/strike-out`, text: 'The amount is due to the customer again. Then write down the right one.' })}>
                  Incorrect entry
                </button>
              ) : null}
            </li>
          ))}
          {back.credits.map((one) => (
            <li key={one.id} className="flex flex-wrap items-start justify-between gap-3 py-2">
              <div>
                <p className={cn('font-bold text-ironman-navy', one.struck && 'line-through')}>{formatBdt(one.amount)} credit for the next order</p>
                <p>
                  “{one.reason}”{one.givenBy ? `, given by ${one.givenBy}` : ''}.{' '}
                  {one.state === 'open' ? `It is applied automatically to the next booking, until ${dayText(one.expiresOn, false)}.` : one.usedOn ? `${formatBdt(one.usedAmount ?? 0)} used on ${one.usedOn}.` : ''}
                </p>
                {one.struck ? (
                  <p className="font-bold">
                    Does not count: “{one.struck}”{one.struckBy ? `, ${one.struckBy}` : ''}{one.struckAt ? `, ${momentText(one.struckAt)}` : ''}
                  </p>
                ) : null}
              </div>
              {givesCredit && one.state === 'open' ? (
                <button type="button" className={plainButton} aria-label={`Strike out the credit of ${formatBdt(one.amount)}`} onClick={() => setOpen({ what: `credit of ${formatBdt(one.amount)}`, path: `/admin/credits/${one.id}/strike-out`, text: 'The customer cannot use it any more. This works only as long as it is not used.' })}>
                  Incorrect entry
                </button>
              ) : one.state === 'open' ? null : (
                <Badge label={creditStates[one.state]} tone="gray" />
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {refundButton || givesCredit ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {refundButton ? (
            <button type="button" className={plainButton} onClick={() => setOpen('refund')}>
              Give {formatBdt(tooMuch)} back
            </button>
          ) : null}
          {givesCredit ? (
            <button type="button" className={plainButton} onClick={() => setOpen('credit')}>
              Give a credit
            </button>
          ) : null}
        </div>
      ) : null}
      {open === 'refund' ? (
        <GiveBack
          orderId={order.id}
          orderNumber={order.orderNumber}
          customer={order.customer.fullName}
          tooMuch={tooMuch}
          phone={order.customer.phone}
          reason={order.status === 'cancelled' ? 'The order was cancelled' : ''}
          onDone={() => void done()}
          onClose={() => setOpen(null)}
        />
      ) : null}
      {open === 'credit' ? <GiveCredit order={order} limit={back.creditLimit} given={back.credits.filter((one) => !one.struck).reduce((sum, one) => sum + one.amount, 0)} onDone={() => void done()} onClose={() => setOpen(null)} /> : null}
      {open && typeof open === 'object' ? <StrikeOut {...open} onDone={() => void done()} onClose={() => setOpen(null)} /> : null}
    </div>
  )
}

/** @param given what the customer has got for this order already */
function GiveCredit({ order, limit, given, onDone, onClose }: { order: OrderResponse; limit: BackResponse['creditLimit']; given: number; onDone: () => void; onClose: () => void }) {
  const left = limit?.left
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(`/admin/orders/${order.id}/credits`, { method: 'POST', body: { amount: Number(amount), reason: reason.trim() } })
      onDone()
    }, `${order.customer.fullName} has the credit and gets a message`)
  }

  return (
    <Dialog title={`Credit for ${order.customer.fullName}`} save={busy ? 'Saving…' : 'Give the credit'} busy={busy || !reason.trim() || left === 0} onSubmit={save} onClose={onClose}>
      <p>
        It is taken off the next order by itself. No money goes out. {left === undefined ? null : <span className="font-bold">{`You can give up to ${formatBdt(limit!.most)} for an order. For this one ${formatBdt(left)} are left. For more, please ask the accounts admin.`}</span>}
      </p>
      <Field label="Amount in taka">
        <AmountInput min={1} max={left || undefined} whole className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      {given > 0 && left !== 0 ? <Sure>Yes, one more credit. For this order {formatBdt(given)} are given already.</Sure> : null}
      {Number(amount) > order.totalAmount && (left === undefined || Number(amount) <= left) ? (
        <Sure key={amount}>
          Yes, {formatBdt(Number(amount))} is right. The whole order costs {formatBdt(order.totalAmount)}.
        </Sure>
      ) : null}
      <ReasonField label="Reason (visible to the customer)" value={reason} onChange={setReason} often={['Sorry that we were late', 'Sorry for the mistake']} />
    </Dialog>
  )
}
