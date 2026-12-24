import { addressText } from '@/components/customer/address-editor'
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
  children?: React.ReactNode
}

/** A pickup or a return: when, where, and who comes. */
export function VisitCard({ visit, forOffice = false, children }: VisitCardProps) {
  const { place } = visit
  return (
    <article className="rounded-lg border border-ironman-navy-100 p-4" aria-label={stopNames[visit.kind]}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-gray-600">
            {stopNames[visit.kind]}
            {visit.tripNumber > 1 ? `, trip ${visit.tripNumber}` : ''}
          </h3>
          <p className="font-bold text-ironman-navy">{visitText(visit)}</p>
        </div>
        <StopBadge state={visit.state} />
      </div>
      {place ? <p className="mt-2 text-sm text-gray-700">{addressText(place)}</p> : null}
      {forOffice && place ? (
        <p className="mt-1 text-sm text-gray-700">
          {place.contactName},{' '}
          <a href={`tel:${place.contactPhone}`} className="font-semibold text-ironman-red">
            {localPhone(place.contactPhone)}
          </a>
          . {contactWays[place.contactWay]}.
        </p>
      ) : null}
      <p className="mt-2 text-sm text-gray-700">
        {visit.deliveryMan ? `${visit.deliveryMan} ${visit.finishedAt ? 'came' : 'comes'}.` : forOffice ? 'No delivery man has this visit.' : 'We will tell you who comes.'}
      </p>
      {visit.finishedAt ? (
        <p className="mt-1 text-sm text-gray-700">
          {momentText(visit.finishedAt)}
          {visit.receivedByName ? `, taken by ${visit.receivedByName}` : ''}
        </p>
      ) : null}
      {visit.charge > 0 ? <p className="mt-1 text-sm font-semibold text-ironman-navy">This extra trip costs {formatBdt(visit.charge)}.</p> : null}
      {children}
    </article>
  )
}
