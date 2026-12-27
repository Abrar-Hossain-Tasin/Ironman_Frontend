import { placeNames } from '@/lib/money'
import { formatBdt } from '@/lib/utils'
import type { CashMan, MoneyPlace, PlaceResponse } from '@/types/money'

const order: MoneyPlace[] = ['delivery_man', 'envelope', 'shop_cash', 'bkash_not_checked', 'bkash', 'owner', 'surplus']

/** Where every taka is. What the owner paid from the own pocket, or nobody can explain, is no place: it stands below the sum and is not taken off it. */
export function Places({ places, men }: { places: PlaceResponse[]; men: CashMan[] }) {
  const missing = (id: string | null) => men.find((man) => man.id === id && man.before > 0)?.before
  const all = order.flatMap((place) => places.filter((one) => one.place === place && one.amount !== 0))
  const isNote = (one: PlaceResponse) => (one.place === 'owner' || one.place === 'surplus') && one.amount < 0
  const shown = all.filter((one) => !isNote(one))
  const lost = men.reduce((sum, man) => sum + Math.max(0, man.before), 0)
  if (all.length === 0) return <p className="mt-2 text-sm text-muted">There is no money recorded yet.</p>
  return (
    <ul className="lines mt-2">
      {shown.map((one) => (
        <li key={one.place + one.personId} className="flex flex-wrap justify-between gap-x-3 py-2">
          <span className="min-w-0 flex-1 basis-32">
            {/* A sentence of its own, or the line below gets into the middle of it in Bangla */}
            <span className="block">{one.place === 'delivery_man' ? (one.amount < 0 ? `${one.person} handed in too much` : `With ${one.person}`) : one.place === 'envelope' ? `Envelope of ${one.person}, not counted` : one.place === 'owner' ? 'Went to the owner or the bank' : placeNames[one.place]}</span>
            {one.place === 'delivery_man' && missing(one.personId) ? <span className="block text-sm font-bold text-bad">{formatBdt(missing(one.personId)!)} of it were not in the envelope</span> : null}
          </span>
          <strong className="ml-auto whitespace-nowrap">{formatBdt(one.amount)}</strong>
        </li>
      ))}
      <li className="flex flex-wrap justify-between gap-x-3 py-2 font-bold">
        <span>All together</span>
        <span className="whitespace-nowrap">{formatBdt(shown.reduce((sum, one) => sum + one.amount, 0))}</span>
      </li>
      {lost > 0 ? <li className="py-2 text-sm font-bold text-bad">{`Of this, ${formatBdt(lost)} are missing and not cleared yet.`}</li> : null}
      {all.filter(isNote).map((one) => (
        <li key={one.place} className="py-2 text-sm text-muted">
          {one.place === 'owner' ? `The owner has paid ${formatBdt(-one.amount)} from the own pocket. It is not taken off the sum.` : `${formatBdt(-one.amount)} of the cash have no explanation. They are in the sum.`}
        </li>
      ))}
    </ul>
  )
}
