// The same rule as com.ironman.service.PriceRule. The backend decides. This copy only shows the total at every
// tap, also without internet. tools/check.mjs runs both with the same examples.

export type PriceNumbers = { deliveryCharge: number; freeDeliveryFrom: number }
export type PriceLine = { quantity: number; unitPrice: number }
export type PriceCoupon = { discountType: 'percent' | 'fixed'; discountValue: number; minOrderAmount?: number | null; maxDiscountAmount?: number | null }
export type Bill = { services: number; delivery: number; extraTrips: number; discount: number; credit: number; total: number }

/** Everything is counted in whole poisha, because 0.1 + 0.2 is not 0.3 for a computer. */
const poisha = (taka: number) => Math.round(taka * 100)

export function servicesTotal(lines: PriceLine[]) {
  return lines.reduce((sum, line) => sum + poisha(line.unitPrice) * line.quantity, 0) / 100
}

/** What a coupon takes off this much work. Nothing below the coupon's smallest order. */
export function couponDiscount(services: number, coupon: PriceCoupon) {
  if (services < (coupon.minOrderAmount ?? 0)) return 0
  let discount =
    coupon.discountType === 'fixed'
      ? poisha(coupon.discountValue)
      : // A percentage can have two decimals. Half a poisha is rounded up, as in the backend
        Math.round((poisha(services) * poisha(coupon.discountValue)) / 10000)
  if (coupon.discountType === 'percent' && coupon.maxDiscountAmount != null) discount = Math.min(discount, poisha(coupon.maxDiscountAmount))
  return Math.min(discount, poisha(services)) / 100
}

export function billOf(services: number, numbers: PriceNumbers, extraTrips = 0, discount = 0, credit = 0): Bill {
  const work = poisha(services)
  // Counted before discounts and credits, so a coupon never takes the free delivery away
  const delivery = work < poisha(numbers.freeDeliveryFrom) ? poisha(numbers.deliveryCharge) : 0
  const off = Math.min(poisha(discount), work)
  const rest = work + delivery + poisha(extraTrips) - off
  const used = Math.min(poisha(credit), rest)
  return { services, delivery: delivery / 100, extraTrips, discount: off / 100, credit: used / 100, total: (rest - used) / 100 }
}
