import { formatBdt } from '@/lib/utils'

type BillProps = {
  services: number
  delivery: number
  freeDeliveryFrom?: number
  extraTrips?: number
  discount?: number
  couponCode?: string | null
  credit?: number
  total: number
}

/** How the total comes about. The same lines at booking, on the order page and at the door. */
export function Bill({ services, delivery, freeDeliveryFrom, extraTrips = 0, discount = 0, couponCode, credit = 0, total }: BillProps) {
  return (
    <dl className="space-y-1 text-sm text-gray-700">
      <Line label="Work" amount={services} />
      <Line label={delivery > 0 ? 'Pickup and return' : 'Pickup and return: free'} amount={delivery} />
      {delivery > 0 && freeDeliveryFrom ? (
        <p className="text-xs text-gray-600">
          Free from {formatBdt(freeDeliveryFrom)} of work, that is {formatBdt(freeDeliveryFrom - services)} more.
        </p>
      ) : null}
      {extraTrips > 0 ? <Line label="Extra trips" amount={extraTrips} /> : null}
      {discount > 0 ? <Line label={couponCode ? `Coupon ${couponCode}` : 'Discount'} amount={-discount} /> : null}
      {credit > 0 ? <Line label="Credit" amount={-credit} /> : null}
      <div className="flex justify-between gap-3 border-t border-ironman-navy-100 pt-2 text-lg font-bold text-ironman-navy">
        <dt>Total</dt>
        <dd>{formatBdt(total)}</dd>
      </div>
    </dl>
  )
}

function Line({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{label}</dt>
      <dd className="whitespace-nowrap font-semibold text-ironman-navy">{amount < 0 ? `− ${formatBdt(-amount)}` : formatBdt(amount)}</dd>
    </div>
  )
}
