import { formatBdt } from '@/lib/utils'
import type { CreditResponse, EnvelopeResponse, MoneyPlace } from '@/types/money'

export const placeNames: Record<MoneyPlace, string> = {
  delivery_man: 'With the delivery man',
  envelope: 'In an envelope, not counted',
  shop_cash: 'In the shop, counted',
  bkash_not_checked: 'bKash, not checked',
  bkash: 'bKash, checked',
  paid_out: 'Paid out',
  owner: 'The owner',
  surplus: 'Extra cash, nobody knows from where'
}

/** So much more than ever before is more likely one digit too many. Without anything to compare with, a sum that no day of a small shop needs. */
export function isFarFromNormal(amount: number, before: number[], usual: number) {
  return amount > (before.length ? Math.max(3 * Math.max(...before), usual / 10) : usual)
}

/** Where money can be paid from. */
export const payFrom: [MoneyPlace, string][] = [
  ['shop_cash', 'Cash of the shop'],
  ['bkash', 'bKash'],
  ['owner', 'The owner']
]

/** "350 less", "5 too much" or "right". */
export function differenceText(envelope: EnvelopeResponse) {
  const { difference } = envelope
  if (difference === null) return 'Not counted yet'
  if (difference === 0) return 'Right'
  return difference < 0 ? `${formatBdt(-difference)} less` : `${formatBdt(difference)} too much`
}

export const creditStates: Record<CreditResponse['state'], string> = { open: 'Can be used', used: 'Used', ended: 'Ended', struck_out: 'Struck out' }
