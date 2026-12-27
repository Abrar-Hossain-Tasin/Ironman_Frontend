import { clockText } from '@/lib/days'
import { isMissed, needsNewTime, stopNames, visitText } from '@/lib/orders'
import { formatBdt } from '@/lib/utils'
import type { OrderResponse, StopKind } from '@/types'

const costOf = (order: OrderResponse, kind: StopKind) => (kind === 'pickup' ? order.nextPickupCost : order.nextDeliveryCost)

/** Whoever asks "did somebody come?" reads the times, the two calls and, in the office, the place. */
export function MissedVisits({ order, forOffice = false, children }: { order: OrderResponse; forOffice?: boolean; children?: React.ReactNode }) {
  if (order.missedVisits.length === 0 && !order.restNeedsTime) return null
  const waiting = needsNewTime(order) ? [order.pickup, order.delivery].find(isMissed) : undefined
  const cost = waiting ? costOf(order, waiting.kind) : 0
  return (
    <section className="note-bad mt-4 p-4 text-sm" aria-label="Missed visits">
      {order.restNeedsTime ? (
        <p className="mb-2 text-base font-bold">The rest of the order is ready. {forOffice ? 'The customer needs to choose a return time.' : 'Please choose a return time.'} There is no charge.</p>
      ) : null}
      {waiting ? (
        <p className="mb-2 text-base font-bold">
          {forOffice
            ? 'The customer needs to choose a new time.'
            : waiting.state === 'not_paid'
              ? 'The full amount was not paid, so we took the parcel back. Please choose a new time.'
              : 'We were unable to meet you. Please choose a new time.'} {cost > 0 ? `Another visit costs ${formatBdt(cost)}.` : 'There is no charge.'}
        </p>
      ) : null}
      <ul className="space-y-2">
        {order.missedVisits.map((visit) => (
          <li key={visit.id}>
            <strong>
              {stopNames[visit.kind]}, {visitText(visit)}:{' '}
            </strong>
            <span>
              {visit.firstCallAt
                ? `${visit.deliveryMan} came at ${clockText(visit.arrivedAt)}, called at ${clockText(visit.firstCallAt)} and ${clockText(visit.secondCallAt)}, and left at ${clockText(visit.finishedAt)}.`
                : `${visit.deliveryMan} came at ${clockText(visit.arrivedAt)} and left at ${clockText(visit.finishedAt)}.`}
            </span>
            {visit.state === 'not_paid' ? <span> The full amount was not paid.</span> : null}
            {visit.shopAtFault ? <span> This was outside the agreed time, so the next visit is free.</span> : null}
            {forOffice && visit.place?.stoodAtLatitude ? (
              <>
                {' '}
                <a
                  className="link"
                  target="_blank"
                  rel="noreferrer"
                  href={`https://www.openstreetmap.org/?mlat=${visit.place.stoodAtLatitude}&mlon=${visit.place.stoodAtLongitude}#map=18/${visit.place.stoodAtLatitude}/${visit.place.stoodAtLongitude}`}
                >
                  Where he stood
                </a>
              </>
            ) : forOffice ? (
              <span> The location was not recorded.</span>
            ) : null}
          </li>
        ))}
      </ul>
      {waiting || order.restNeedsTime ? children : null}
    </section>
  )
}
