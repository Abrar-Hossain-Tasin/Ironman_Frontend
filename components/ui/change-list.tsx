'use client'

import { useState } from 'react'
import { dayText, hourText, momentText } from '@/lib/days'
import { bkashKinds } from '@/lib/orders'
import type { BkashKind, ChangeResponse } from '@/types'

const names: Record<string, string> = {
  piece_limit: 'Pieces a day',
  open: 'Open',
  weekly_day_off: 'Weekly day off',
  service_days: 'Days for the work',
  same_day_hours: 'Hours for the same day',
  same_day_pieces: 'Pieces a day for the same day',
  name: 'Name',
  name_bn: 'Bangla name',
  usual_delivery_man: 'Regular delivery man',
  served: 'Service available',
  visits: 'Visits',
  offered: 'Offered',
  always_photo: 'Always a photo',
  delivery_charge_on: 'Charge for pickup and return',
  delivery_charge: 'Delivery charge',
  free_delivery_from: 'Free delivery from',
  extra_trip_charge: 'Third trip',
  same_day: 'Back on the same day',
  same_day_price: 'Extra price for the same day',
  change_amount: 'Change for a delivery man',
  credit_limit: 'Credit by the operations admin, at most',
  credit_days: 'Days a credit counts',
  loss_factor: 'Lost piece, times the price',
  bkash_number: 'bKash number',
  bkash_kind: 'Kind of the bKash number',
  claim_hours: 'Hours to report a problem',
  answer_hours: 'Hours for our answer',
  search_hours: 'Hours to look for a missing item',
  door_wait_minutes: 'Minutes to wait at the door',
  refund_days: 'Working days until a refund',
  hours: 'Hours',
  tagline: 'Short line',
  tagline_bn: 'Bangla short line',
  address: 'Address',
  address_bn: 'Bangla address',
  city: 'City',
  city_bn: 'Bangla city',
  main_color: 'Main colour',
  accent_color: 'Second colour',
  logo: 'Logo',
  shop_phone: 'Shop phone number',
  shop_email: 'Shop email address',
  pay_cuts: 'Cuts from a pay',
  customers_see: 'Customers see the delivery man on the map',
  following: 'Follow the delivery men during the working hours',
  follow_hours: 'Working hours for the location',
  standing_minutes: 'Minutes in one place',
  phone_order_copy: 'Copy of an order by phone'
}
const copies: Record<string, string> = { sms: 'As an SMS', email: 'As an email', none: 'No copy' }
/** The newest ones. The others come with one tap. */
const FIRST = 8

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function valueText(what: string, value: string | null) {
  if (value === null) return what === 'same_day_hours' ? 'never' : 'none'
  // "09:00 to 22:00", as the rest of the page writes it
  if (what === 'follow_hours') return value.split(' to ').map(hourText).join(' to ')
  if (what === 'bkash_kind') return bkashKinds[value as BkashKind] ?? value
  if (what === 'phone_order_copy') return copies[value] ?? value
  if (what === 'weekly_day_off') return weekdays[Number(value)]
  if (['pay_cuts', 'delivery_charge_on', 'same_day', 'customers_see', 'following'].includes(what)) return value === 'on' ? 'switched on' : 'switched off'
  return value === 'true' ? 'yes' : value === 'false' ? 'no' : value
}

/** Who changed what, when and why. The newest first. */
export function ChangeList({ changes }: { changes: ChangeResponse[] }) {
  const [showsAll, setShowsAll] = useState(false)
  if (!changes.length) return null
  return (
    <section aria-label="Recent changes">
      <h2 className="heading">Recent changes</h2>
      <ul className="card lines mt-3 px-5 py-1 text-sm text-muted">
        {changes.slice(0, showsAll ? undefined : FIRST).map((change) => (
          <li key={change.at + change.what + change.about} className="py-3">
            <strong>
              {change.about ? `${/^\d{4}-\d\d-\d\d$/.test(change.about) ? dayText(change.about, false) : change.about}: ` : ''}
              {names[change.what] ?? change.what}
            </strong>{' '}
            {valueText(change.what, change.oldValue)} → {valueText(change.what, change.newValue)}
            <span className="block">
              “{change.reason}”, {change.by}, {momentText(change.at)}
            </span>
          </li>
        ))}
      </ul>
      {!showsAll && changes.length > FIRST ? (
        <button type="button" onClick={() => setShowsAll(true)} className="btn-plain mt-4">
          Show all
        </button>
      ) : null}
    </section>
  )
}
