import { FinishPicture } from '@/components/orders/finish-picture'
import { SameDayMark } from '@/components/orders/same-day'
import { Badge } from '@/components/ui/status-badge'
import { dayInside, hourText } from '@/lib/days'
import { cn } from '@/lib/utils'
import { asideText, careNames, here, isAside, pieceName, signsOf, tagText } from '@/lib/pieces'
import type { OrderStatus, ShopLine, ShopOrder } from '@/types'

const overStatuses: OrderStatus[] = ['delivered', 'closed', 'cancelled']

/** The last four digits are what people call out to each other. */
export function OrderHeading({ order, children }: { order: Pick<ShopOrder, 'orderNumber' | 'dueDay' | 'dueTime' | 'late'> & { sameDay?: boolean; status?: OrderStatus }; children?: React.ReactNode }) {
  const cut = order.orderNumber.length - 4
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 aria-label={order.orderNumber}>
          <span className="text-sm">{order.orderNumber.slice(0, cut)}</span>
          <span className="text-2xl font-bold">{order.orderNumber.slice(cut)}</span>
        </h3>
        {order.status && overStatuses.includes(order.status) ? null : (
          <p className={cn('text-sm font-bold', order.late ? 'text-ironman-red-dark' : '')}>
            Goes back {dayInside(order.dueDay)}, {hourText(order.dueTime)}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {order.sameDay ? <SameDayMark /> : null}
        {order.late ? <Badge label="Late" tone="red" /> : null}
        {children}
      </div>
    </div>
  )
}

/** What has to be done, with hanger or fold as a picture, and every piece that needs care. */
export function ShopLines({ lines, big = false }: { lines: ShopLine[]; big?: boolean }) {
  return (
    <ul className={cn('space-y-2', big && 'text-lg')}>
      {lines.map((line) => {
        const lost = line.pieces.length - here(line).length
        const special = here(line)
          .map((piece, index) => ({ piece, name: pieceName(piece, index), signs: [...(piece.care && piece.care !== 'normal' ? [careNames[piece.care]] : []), ...signsOf(piece), ...(isAside(piece) || piece.mark === 'refused' ? [asideText(piece)] : [])] }))
          .filter(({ signs }) => signs.length)
        const tags = tagText(here(line).map((piece) => piece.tag))
        return (
          <li key={line.itemId} className={big ? 'flex items-center gap-4' : undefined}>
            {big ? <FinishPicture finish={line.finish} big /> : null}
            <div>
              <strong>
                {here(line).length} × {line.clothing}
              </strong>
              , {line.service} {big ? null : <FinishPicture finish={line.finish} />}
              {tags ? <span className="block text-sm">Tag {tags}</span> : null}
              {line.notes ? <span className="block">“{line.notes}”</span> : null}
              {special.map(({ piece, name, signs }) => (
                <span key={piece.id} className="block font-bold text-ironman-red-dark">
                  {name}: {signs.join(', ')}
                </span>
              ))}
              {lost ? <span className="block font-bold text-ironman-red-dark">{lost} missing</span> : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
