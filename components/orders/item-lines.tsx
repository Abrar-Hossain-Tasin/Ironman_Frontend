import { FinishPicture } from '@/components/orders/finish-picture'
import { formatBdt } from '@/lib/utils'
import type { Finish } from '@/types'

type Line = {
  clothingTypeName: string
  serviceCategoryName: string
  quantity: number
  /** At the door, if somebody has counted. */
  counted?: number | null
  /** When the bag was opened. */
  inShop?: number | null
  /** What there really is. */
  pieces?: number | null
  finish: Finish
  notes?: string | null
  subtotal?: number
}

/** Every count that said something else. */
function Differences({ item: { quantity, counted, inShop, pieces } }: { item: Line }) {
  if (pieces == null) return null
  const others = [quantity === 0 ? 'not booked' : quantity !== pieces ? `${quantity} booked` : '', counted != null && counted !== pieces ? `${counted} at the door` : '', inShop != null && inShop !== pieces ? `${inShop} in the shop` : ''].filter(Boolean)
  if (!others.length) return null
  return (
    <span className="font-normal text-muted">
      {' ('}
      {others.map((text, index) => (
        <span key={text}>
          {index ? ', ' : ''}
          {text}
        </span>
      ))}
      {')'}
    </span>
  )
}

/** The pieces of an order, line by line, with "hanger" or "fold" and the note. */
export function ItemLines({ items }: { items: Line[] }) {
  return (
    <ul className="lines">
      {items.map((item, index) => (
        <li key={index} className="flex items-start justify-between gap-3 py-2 text-sm">
          <div>
            <p className="font-bold">
              {item.pieces ?? item.quantity} × {item.clothingTypeName}, {item.serviceCategoryName}
              <Differences item={item} />
            </p>
            <FinishPicture finish={item.finish} />
            {item.notes ? <p className="mt-0.5 typed">“{item.notes}”</p> : null}
          </div>
          {item.subtotal !== undefined ? <span className="whitespace-nowrap font-bold text-ironman-navy">{formatBdt(item.subtotal)}</span> : null}
        </li>
      ))}
    </ul>
  )
}
