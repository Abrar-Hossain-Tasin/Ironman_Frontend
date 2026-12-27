import { formatBdt } from '@/lib/utils'
import type { CreditResponse, EnvelopeResponse, MoneyPlace } from '@/types/money'

export const placeNames: Record<MoneyPlace, string> = {
  delivery_man: 'With the delivery man',
  envelope: 'In an envelope, not counted',
  shop_cash: 'In the shop, counted',
  bkash_not_checked: 'bKash, not checked',
  bkash: 'bKash, checked',
  paid_out: 'Paid out',
  owner: 'The owner'
}

/** Where money can be paid from. */
export const payFrom: [MoneyPlace, string][] = [
  ['shop_cash', 'Cash of the shop'],
  ['bkash', 'bKash'],
  ['owner', 'The owner']
]

/** "350 less", "5 more" or "right". */
export function differenceText(envelope: EnvelopeResponse) {
  const { difference } = envelope
  if (difference === null) return 'Not counted yet'
  if (difference === 0) return 'Right'
  return `${formatBdt(Math.abs(difference))} ${difference < 0 ? 'less' : 'more'}`
}

export const creditStates: Record<CreditResponse['state'], string> = { open: 'Can be used', used: 'Used', ended: 'Ended', struck_out: 'Struck out' }
