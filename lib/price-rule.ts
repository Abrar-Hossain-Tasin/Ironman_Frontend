// The same rule as com.ironman.service.PriceRule. The backend decides. This copy only shows the total at every
// tap, also without internet. tools/check.mjs runs both with the same examples.

export type SameDayPrice = { type: 'percent' | 'fixed'; value: number }
/** sameDay: only for an order that comes back on the day of its pickup. */
export type PriceNumbers = { deliveryCharge: number; freeDeliveryFrom: number; sameDay: SameDayPrice | null }
export type PriceLine = { quantity: number; unitPrice: number }
export type PriceCoupon = { discountType: 'percent' | 'fixed'; discountValue: number; minOrderAmount?: number | null; maxDiscountAmount?: number | null }
export type Bill = { services: number; delivery: number; extraTrips: number; sameDay: number; discount: number; credit: number; total: number }

/** Everything is counted in whole poisha, because 0.1 + 0.2 is not 0.3 for a computer. */
const poisha = (taka: number) => Math.round(taka * 100)

export function servicesTotal(lines: PriceLine[]) {
  return lines.reduce((sum, line) => sum + poisha(line.unitPrice) * line.quantity, 0) / 100
}

/** What this much work costs on top on the same day, rounded up to a whole taka. Work that was not done costs nothing on top. */
export function sameDayCharge(services: number, { type, value }: SameDayPrice) {
  if (!services) return 0
  return Math.ceil(type === 'fixed' ? value : (poisha(services) * poisha(value)) / 1_000_000)
}

/** What a coupon takes off this much work, rounded up to a whole taka, because nobody pays half a taka. Nothing below the coupon's smallest order. */
export function couponDiscount(services: number, coupon: PriceCoupon) {
  if (services < (coupon.minOrderAmount ?? 0)) return 0
  let discount =
    coupon.discountType === 'fixed'
      ? poisha(coupon.discountValue)
      : // A percentage can have two decimals
        Math.ceil((poisha(services) * poisha(coupon.discountValue)) / 1_000_000) * 100
  if (coupon.discountType === 'percent' && coupon.maxDiscountAmount != null) discount = Math.min(discount, poisha(coupon.maxDiscountAmount))
  return Math.min(discount, poisha(services)) / 100
}

export function billOf(services: number, numbers: PriceNumbers, extraTrips = 0, discount = 0, credit = 0): Bill {
  const work = poisha(services)
  // Counted before discounts and credits, so a coupon never takes the free delivery away
  const delivery = work < poisha(numbers.freeDeliveryFrom) ? poisha(numbers.deliveryCharge) : 0
  const sameDay = numbers.sameDay ? sameDayCharge(services, numbers.sameDay) : 0
  const off = Math.min(poisha(discount), work)
  const rest = work + delivery + poisha(extraTrips) + poisha(sameDay) - off
  const used = Math.min(poisha(credit), rest)
  return { services, delivery: delivery / 100, extraTrips, sameDay, discount: off / 100, credit: used / 100, total: (rest - used) / 100 }
}
