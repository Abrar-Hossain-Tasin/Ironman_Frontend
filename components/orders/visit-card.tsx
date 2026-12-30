import { addressText, AddressWords } from '@/components/customer/address-editor'
import { StopBadge } from '@/components/ui/status-badge'
import { momentText } from '@/lib/days'
import { stopNames, visitText } from '@/lib/orders'
import { formatBdt, localPhone } from '@/lib/utils'
import type { StopResponse } from '@/types'

const contactWays = { message: 'Send a message at the door', call: 'Call at the door', no_bell: 'Do not ring the bell' }

type VisitCardProps = {
  visit: StopResponse
  /** The office sees who opens the door and how to reach them. */
  forOffice?: boolean
  /** The other visit of the order. An address stands there only once. */
  other?: StopResponse
  /** Stands at the top of the page already. */
  customerPhone?: string | null
  children?: React.ReactNode
}

/** A pickup or a return: when, where, and who comes. */
export function VisitCard({ visit, forOffice = false, other, customerPhone, children }: VisitCardProps) {
  const { place } = visit
  const isSamePlace = Boolean(place && other?.place && addressText(place) === addressText(other.place))
  return (
    <article className="well p-4" aria-label={stopNames[visit.kind]}>
      <h3 className="label">
        {stopNames[visit.kind]}
        {visit.tripNumber > 1 ? `, trip ${visit.tripNumber}` : ''}
      </h3>
      <p className="font-bold">{visitText(visit)}</p>
      {/* Always below the time, so that two cards beside each other look the same */}
      <p className="mt-1.5 flex">
        <StopBadge state={visit.state} />
      </p>
      {place ? <p className="mt-2 text-sm text-muted">{isSamePlace ? 'At the same address' : <AddressWords address={place} />}</p> : null}
      {forOffice && place ? (
        <p className="mt-1 text-sm text-muted">
          {place.contactPhone === customerPhone ? null : (
            <>
              {place.contactName},{' '}
              <a href={`tel:${place.contactPhone}`} className="link">
                {localPhone(place.contactPhone)}
              </a>
              .{' '}
            </>
          )}
          {contactWays[place.contactWay]}.
        </p>
      ) : null}
      <p className="mt-2 text-sm text-muted">
        {visit.deliveryMan ? visit.finishedAt ? `Visited by ${visit.deliveryMan}.` : `Assigned to ${visit.deliveryMan}.` : forOffice ? 'No delivery man is assigned yet.' : 'We will let you know who is coming.'}
      </p>
      {forOffice && visit.deliveryManPhone && !visit.finishedAt ? (
        <p className="text-sm">
          <a href={`tel:${visit.deliveryManPhone}`} className="link inline-block py-1">
            {localPhone(visit.deliveryManPhone)}
          </a>
        </p>
      ) : null}
      {visit.finishedAt ? (
        <p className="mt-1 text-sm text-muted">
          {momentText(visit.finishedAt)}
          {visit.receivedByName ? `, taken by ${visit.receivedByName}` : ''}
        </p>
      ) : null}
      {visit.charge > 0 ? <p className="mt-1 text-sm font-bold">This extra visit costs {formatBdt(visit.charge)}.</p> : null}
      {children}
    </article>
  )
}
