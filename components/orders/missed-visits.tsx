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
    <section className="mt-4 rounded-lg bg-ironman-red-50 p-4 text-sm text-gray-700" aria-label="Missed visits">
      {order.restNeedsTime ? (
        <p className="mb-2 text-base font-bold text-ironman-navy">The rest of the order is ready. {forOffice ? 'The customer has to choose when it comes.' : 'Please choose when we bring it.'} It is free.</p>
      ) : null}
      {waiting ? (
        <p className="mb-2 text-base font-bold text-ironman-navy">
          {forOffice
            ? 'The customer has to choose a new time.'
            : waiting.state === 'not_paid'
              ? 'The parcel was not paid in full, so we took it back. Please choose a new time.'
              : 'We did not meet you. Please choose a new time.'} {cost > 0 ? `One more trip costs ${formatBdt(cost)}.` : 'It is free.'}
        </p>
      ) : null}
      <ul className="space-y-2">
        {order.missedVisits.map((visit) => (
          <li key={visit.id}>
            <strong className="text-ironman-navy">
              {stopNames[visit.kind]}, {visitText(visit)}:{' '}
            </strong>
            {visit.deliveryMan} came at {clockText(visit.arrivedAt)}
            {visit.firstCallAt ? `, called at ${clockText(visit.firstCallAt)} and ${clockText(visit.secondCallAt)}` : ''}, and left at {clockText(visit.finishedAt)}.
            {visit.state === 'not_paid' ? ' It was not paid in full.' : ''}
            {visit.shopAtFault ? ' That was outside the promised time, so the next trip is free.' : ''}
            {forOffice && visit.place?.stoodAtLatitude ? (
              <>
                {' '}
                <a
                  className="font-semibold text-ironman-red"
                  target="_blank"
                  rel="noreferrer"
                  href={`https://www.openstreetmap.org/?mlat=${visit.place.stoodAtLatitude}&mlon=${visit.place.stoodAtLongitude}#map=18/${visit.place.stoodAtLatitude}/${visit.place.stoodAtLongitude}`}
                >
                  Where he stood
                </a>
              </>
            ) : forOffice ? (
              ' His phone did not tell the place.'
            ) : null}
          </li>
        ))}
      </ul>
      {waiting || order.restNeedsTime ? children : null}
    </section>
  )
}
