import { placeNames } from '@/lib/money'
import { formatBdt } from '@/lib/utils'
import type { CashMan, MoneyPlace, PlaceResponse } from '@/types/money'

const order: MoneyPlace[] = ['delivery_man', 'envelope', 'shop_cash', 'bkash_not_checked', 'bkash', 'owner']

/** Where every taka is. What the owner took out or put in stands in the last line. */
export function Places({ places, men }: { places: PlaceResponse[]; men: CashMan[] }) {
  const missing = (id: string | null) => men.find((man) => man.id === id && man.before > 0)?.before
  const shown = order.flatMap((place) => places.filter((one) => one.place === place && one.amount !== 0))
  if (shown.length === 0) return <p className="mt-2 text-sm text-gray-700">No money anywhere yet.</p>
  return (
    <ul className="mt-2 divide-y divide-ironman-navy-100">
      {shown.map((one) => (
        <li key={one.place + one.personId} className="flex justify-between gap-3 py-2 text-gray-700">
          <span>
            {one.place === 'delivery_man' ? `With ${one.person}` : one.place === 'envelope' ? `Envelope of ${one.person}, not counted` : one.place === 'owner' ? (one.amount > 0 ? 'Went to the owner or the bank' : 'The owner has put in') : placeNames[one.place]}
            {one.place === 'delivery_man' && missing(one.personId) ? <span className="block text-sm font-semibold text-ironman-red">{formatBdt(missing(one.personId)!)} of it are missing since an earlier envelope</span> : null}
          </span>
          <strong className="whitespace-nowrap text-ironman-navy">{formatBdt(one.place === 'owner' ? Math.abs(one.amount) : one.amount)}</strong>
        </li>
      ))}
    </ul>
  )
}
