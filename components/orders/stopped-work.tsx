'use client'

import { mainButton, plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { pieces } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
import type { OrderResponse } from '@/types'

type StoppedWorkProps = {
  order: OrderResponse
  forOffice?: boolean
  /** Without it nobody answers here. */
  onChanged?: (order: OrderResponse) => void
}

/** The customer cancels after the pickup: what is finished, what it costs, and the yes. */
export function StoppedWork({ order, forOffice = false, onChanged }: StoppedWorkProps) {
  const { busy, run } = useAction()
  const stopped = order.stopped
  if (!stopped) return null
  const { total } = stopped
  const [work, trips, sameDay] = [stopped.services ?? 0, stopped.delivery ?? 0, stopped.sameDay ?? 0]
  const parts = [
    `${stopped.finished} finished`,
    ...(stopped.washed ? [`${stopped.washed} washed and not ironed`] : []),
    ...(stopped.untouched ? [`${stopped.untouched} not begun`] : [])
  ].join(', ')

  function answer(yes: boolean) {
    void run(async () => onChanged?.(await apiFetch<OrderResponse>(`/orders/${order.id}/stop-answer`, { method: 'POST', body: { yes, total } })), yes ? 'The order has been cancelled. The clothes will be returned' : 'We are continuing the work')
  }

  if (stopped.agreedAt) {
    return (
      <p className="well mt-3 px-4 py-3">
        <strong>Cancelled after the pickup:</strong> {parts}. {forOffice ? `The customer said yes to ${formatBdt(total ?? 0)}, ${momentText(stopped.agreedAt)}.` : `The cost is ${formatBdt(total ?? 0)}, and your clothes will be returned.`}
      </p>
    )
  }
  return (
    <section className="note-warn mt-3 p-4" aria-label="The work has been stopped">
      <h3 className="heading">The work has been stopped</h3>
      <p>
        {forOffice ? `“${stopped.reason}”, ${stopped.by}, ` : 'You asked to cancel this order. Stopped '}
        {momentText(stopped.at)}.
      </p>
      {total === null ? (
        <p className="mt-1 font-bold">The shop is now checking how much work is complete. {forOffice ? 'The customer will then see the cost.' : 'The cost will then be shown here.'}</p>
      ) : (
        <>
          <p className="mt-2">
            Of {pieces(order.pieces)}: <strong>{parts}</strong>.
          </p>
          <dl className="mt-2 max-w-xs space-y-1">
            <div className="flex justify-between gap-3">
              <dt>Completed work</dt>
              <dd className="font-bold text-ironman-navy">{formatBdt(work)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Pickup and return</dt>
              <dd className="font-bold text-ironman-navy">{formatBdt(trips)}</dd>
            </div>
            {sameDay > 0 ? (
              <div className="flex justify-between gap-3">
                <dt>Back on the same day</dt>
                <dd className="font-bold text-ironman-navy">{formatBdt(sameDay)}</dd>
              </div>
            ) : null}
            {work + trips + sameDay !== total ? (
              <div className="flex justify-between gap-3">
                <dt>Coupon, credit and extra visits</dt>
                <dd className="font-bold text-ironman-navy">{formatBdt(total - work - trips - sameDay)}</dd>
              </div>
            ) : null}
            <div className="flex flex-wrap justify-between gap-x-3 border-t border-warn/30 pt-1 text-xl font-bold">
              <dt>Total</dt>
              <dd>{formatBdt(total)}</dd>
            </div>
          </dl>
        </>
      )}
      {onChanged ? (
        <>
          {forOffice && total !== null ? <p className="mt-2 text-sm">Only press yes when the customer has said it on the phone.</p> : null}
          <div className="mt-3 flex flex-wrap gap-3">
            {total !== null ? (
              <button type="button" className={mainButton} disabled={busy} onClick={() => answer(true)}>
                {forOffice ? `The customer says yes to ${formatBdt(total)}` : `Yes, cancel and pay ${formatBdt(total)}`}
              </button>
            ) : null}
            <button type="button" className={plainButton} disabled={busy} onClick={() => answer(false)}>
              No, please finish the work
            </button>
          </div>
        </>
      ) : null}
    </section>
  )
}
