import Link from 'next/link'
import { momentText } from '@/lib/days'
import { aboutText, subjectName, valueText, whatText } from '@/lib/history'
import type { HistoryEntry } from '@/types'

type HistoryListProps = {
  entries: HistoryEntry[]
  /** On the page of an order everybody knows which order it is. */
  ofOrder?: boolean
}

/** Who did what, when and why. Nobody can change or delete an entry. */
export function HistoryList({ entries, ofOrder = false }: HistoryListProps) {
  return (
    <ul className="divide-y divide-ironman-navy-100 text-sm text-gray-700">
      {entries.map((entry, index) => {
        const about = aboutText(entry)
        const [before, after] = [valueText(entry, entry.oldValue), valueText(entry, entry.newValue)]
        return (
          <li key={index} className="py-3">
            <p className="text-ironman-navy">
              {!ofOrder && entry.orderNumber ? (
                <>
                  <Link href={`/admin/orders/${entry.orderId}`} className="font-semibold text-ironman-red">
                    {entry.orderNumber}
                  </Link>{' '}
                </>
              ) : null}
              {about ? <strong>{about}</strong> : <strong>{subjectName(entry.subject)}</strong>}
              <span>: {whatText(entry)}</span>
              {before || after ? (
                <span className="font-semibold">
                  {' '}
                  {before ? <span>{before}</span> : null}
                  {before && after ? ' → ' : null}
                  {after ? <span>{after}</span> : null}
                </span>
              ) : null}
            </p>
            {entry.reason ? <p>{entry.reason}</p> : null}
            <p className="text-xs text-gray-600">
              {entry.by ?? 'The system'}, {momentText(entry.at)}
            </p>
          </li>
        )
      })}
    </ul>
  )
}
