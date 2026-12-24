import { FinishPicture } from '@/components/orders/finish-picture'
import { formatBdt } from '@/lib/utils'
import type { Finish } from '@/types'

type Line = {
  clothingTypeName: string
  serviceCategoryName: string
  quantity: number
  /** At the door, if somebody has counted. */
  counted?: number | null
  finish: Finish
  notes?: string | null
  subtotal?: number
}

/** The pieces of an order, line by line, with "hanger" or "fold" and the note. */
export function ItemLines({ items }: { items: Line[] }) {
  return (
    <ul className="divide-y divide-ironman-navy-100">
      {items.map((item, index) => (
        <li key={index} className="flex items-start justify-between gap-3 py-2 text-sm">
          <div>
            <p className="font-semibold text-ironman-navy">
              {item.counted ?? item.quantity} × {item.clothingTypeName}, {item.serviceCategoryName}
              {item.counted != null && item.counted !== item.quantity ? <span className="font-normal text-gray-600"> ({item.quantity} booked)</span> : null}
            </p>
            <FinishPicture finish={item.finish} />
            {item.notes ? <p className="mt-0.5 text-gray-700">“{item.notes}”</p> : null}
          </div>
          {item.subtotal !== undefined ? <span className="whitespace-nowrap font-semibold text-ironman-navy">{formatBdt(item.subtotal)}</span> : null}
        </li>
      ))}
    </ul>
  )
}
