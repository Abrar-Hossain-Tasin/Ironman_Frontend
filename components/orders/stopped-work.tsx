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
  const parts = [
    `${stopped.finished} finished`,
    ...(stopped.washed ? [`${stopped.washed} washed and not ironed`] : []),
    ...(stopped.untouched ? [`${stopped.untouched} not begun`] : [])
  ].join(', ')

  function answer(yes: boolean) {
    void run(async () => onChanged?.(await apiFetch<OrderResponse>(`/orders/${order.id}/stop-answer`, { method: 'POST', body: { yes, total } })), yes ? 'The order is cancelled. The clothes come back' : 'We go on with the work')
  }

  if (stopped.agreedAt) {
    return (
      <p className="mt-3 rounded-lg bg-ironman-navy-50 px-3 py-2 text-gray-700">
        <strong className="text-ironman-navy">Cancelled after the pickup:</strong> {parts}. {forOffice ? `The customer said yes to ${formatBdt(total ?? 0)}, ${momentText(stopped.agreedAt)}.` : `It costs ${formatBdt(total ?? 0)}, and your clothes come back.`}
      </p>
    )
  }
  return (
    <section className="mt-3 rounded-lg border border-yellow-400 bg-yellow-50 p-4 text-gray-700" aria-label="The work is stopped">
      <h3 className="text-lg font-bold text-ironman-navy">The work is stopped</h3>
      <p>
        {forOffice ? `“${stopped.reason}”, ${stopped.by}, ` : 'You want to cancel this order. Stopped '}
        {momentText(stopped.at)}.
      </p>
      {total === null ? (
        <p className="mt-1 font-semibold">The shop counts now what is finished. {forOffice ? 'After that the customer sees the cost.' : 'After that you see here what it costs.'}</p>
      ) : (
        <>
          <p className="mt-2">
            Of {pieces(order.pieces)}: <strong className="text-ironman-navy">{parts}</strong>.
          </p>
          <dl className="mt-2 max-w-xs space-y-1">
            <div className="flex justify-between gap-3">
              <dt>Finished work</dt>
              <dd className="font-semibold text-ironman-navy">{formatBdt(stopped.services ?? 0)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Pickup and return</dt>
              <dd className="font-semibold text-ironman-navy">{formatBdt(stopped.delivery ?? 0)}</dd>
            </div>
            {(stopped.services ?? 0) + (stopped.delivery ?? 0) !== total ? (
              <div className="flex justify-between gap-3">
                <dt>Coupon, credit and extra trips</dt>
                <dd className="font-semibold text-ironman-navy">{formatBdt(total - (stopped.services ?? 0) - (stopped.delivery ?? 0))}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-3 border-t border-yellow-400 pt-1 text-xl font-bold text-ironman-navy">
              <dt>Together</dt>
              <dd>{formatBdt(total)}</dd>
            </div>
          </dl>
        </>
      )}
      {onChanged ? (
        <>
          {forOffice && total !== null ? <p className="mt-2 text-sm">Only press yes when the customer has said it on the phone.</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {total !== null ? (
              <button type="button" className={mainButton} disabled={busy} onClick={() => answer(true)}>
                {forOffice ? `The customer says yes to ${formatBdt(total)}` : `Yes, cancel it for ${formatBdt(total)}`}
              </button>
            ) : null}
            <button type="button" className={plainButton} disabled={busy} onClick={() => answer(false)}>
              No, please finish it
            </button>
          </div>
        </>
      ) : null}
    </section>
  )
}
