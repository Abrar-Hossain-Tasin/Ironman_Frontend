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
  unitPrice?: number
  /** So many cost less than the price, or nothing, for example because the shop pays for one. */
  lessPieces?: number | null
  lessReason?: string | null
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
      {items.map((item, index) => {
        // "5 × Shirt, BDT 80" adds up for nobody: the full price, and in a line of its own what the shop does not charge
        const full = (item.lessPieces ?? 0) > 0 && item.unitPrice !== undefined && item.subtotal !== undefined ? item.unitPrice * (item.pieces ?? item.quantity) : null
        return (
          <li key={index} className="py-2 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-bold">
                  {item.pieces ?? item.quantity} × {item.clothingTypeName}, {item.serviceCategoryName}
                  <Differences item={item} />
                </p>
                <FinishPicture finish={item.finish} />
                {item.notes ? <p className="mt-0.5 typed">“{item.notes}”</p> : null}
              </div>
              {item.subtotal !== undefined ? <span className="whitespace-nowrap font-bold text-ironman-navy">{formatBdt(full ?? item.subtotal)}</span> : null}
            </div>
            {full !== null && item.subtotal !== undefined ? (
              <p className="mt-1 flex items-start justify-between gap-3">
                <span>{item.lessReason ? `${item.lessPieces} of them: ${item.lessReason}` : `${item.lessPieces} of them cost less`}</span>
                <span className="whitespace-nowrap font-bold text-good">−{formatBdt(full - item.subtotal)}</span>
              </p>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
