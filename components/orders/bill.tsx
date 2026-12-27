import { formatBdt } from '@/lib/utils'

type BillProps = {
  services: number
  delivery: number
  freeDeliveryFrom?: number
  extraTrips?: number
  /** On top, because the clothes come back on the day of the pickup. */
  sameDay?: number
  discount?: number
  couponCode?: string | null
  credit?: number
  total: number
}

/** How the total comes about. The same lines at booking, on the order page and at the door. */
export function Bill({ services, delivery, freeDeliveryFrom, extraTrips = 0, sameDay = 0, discount = 0, couponCode, credit = 0, total }: BillProps) {
  return (
    <dl className="space-y-1 text-sm text-muted">
      <Line label="Price of the work" amount={services} />
      <Line label="Pickup and return" amount={delivery || 'free'} />
      {delivery > 0 && freeDeliveryFrom ? (
        <p className="text-xs text-muted">
          Free for orders of {formatBdt(freeDeliveryFrom)} or more. Add {formatBdt(freeDeliveryFrom - services)} more to qualify.
        </p>
      ) : null}
      {extraTrips > 0 ? <Line label="Extra visits" amount={extraTrips} /> : null}
      {sameDay > 0 ? <Line label="Back on the same day" amount={sameDay} /> : null}
      {discount > 0 ? <Line label={couponCode ? `Coupon ${couponCode}` : 'Discount'} amount={-discount} /> : null}
      {credit > 0 ? <Line label="Credit" amount={-credit} /> : null}
      <div className="flex flex-wrap justify-between gap-x-3 border-t border-line pt-2 heading">
        <dt>Total</dt>
        <dd>{formatBdt(total)}</dd>
      </div>
    </dl>
  )
}

function Line({ label, amount }: { label: string; amount: number | 'free' }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{label}</dt>
      <dd className="whitespace-nowrap font-bold text-ironman-navy">{amount === 'free' ? 'Free' : formatBdt(amount)}</dd>
    </div>
  )
}
