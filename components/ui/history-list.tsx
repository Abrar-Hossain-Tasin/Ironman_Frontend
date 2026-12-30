import Link from 'next/link'
import { momentText } from '@/lib/days'
import { aboutText, isCrossedOut, subjectName, valueText, whatText } from '@/lib/history'
import { officeOrderPage } from '@/lib/menu'
import type { HistoryEntry } from '@/types'

type HistoryListProps = {
  entries: HistoryEntry[]
  /** On the page of an order everybody knows which order it is. */
  ofOrder?: boolean
}

/** Who did what, when and why. Nobody can change or delete an entry. */
export function HistoryList({ entries, ofOrder = false }: HistoryListProps) {
  return (
    <ul className="lines text-sm">
      {entries.map((entry, index) => {
        const about = aboutText(entry)
        const [before, after] = [valueText(entry, entry.oldValue), valueText(entry, entry.newValue)]
        // A name alone reads as if the visit was given to him
        const isTakenAway = entry.what === 'delivery_man' && before && !after
        return (
          <li key={index} className="py-3">
            <p>
              {!ofOrder && entry.orderNumber && entry.orderId ? (
                <>
                  <Link href={officeOrderPage(entry.orderId)} className="link">
                    {entry.orderNumber}
                  </Link>{' '}
                </>
              ) : null}
              {about ? <strong>{about}</strong> : <strong>{subjectName(entry.subject)}</strong>}
              {about && isCrossedOut(entry) ? <strong className="text-bad"> Crossed out</strong> : null}
              <span>: {whatText(entry)}</span>
              {before || after ? (
                <span className="font-bold">
                  {' '}
                  {before ? <span>{before}</span> : null}
                  {before && after ? ' → ' : null}
                  {after ? <span>{after}</span> : null}
                  {isTakenAway ? <> → <span>nobody</span></> : null}
                </span>
              ) : null}
            </p>
            {entry.reason ? <p className="text-muted">{entry.reason}</p> : null}
            <p className="text-xs text-muted">
              {entry.by ?? 'System'}, {momentText(entry.at)}
            </p>
          </li>
        )
      })}
    </ul>
  )
}
