import type { PaymentResponse } from '@/types'

/** Received at the door is not in the shop. Null: there is nothing to say about the way of the money. */
export function cashOnItsWay({ state, cashIsWith }: Pick<PaymentResponse, 'state' | 'cashIsWith'>) {
  if (state !== 'received' || !cashIsWith) return null
  if (cashIsWith.startsWith('with ')) return 'With the delivery man'
  return cashIsWith.startsWith('in the envelope') ? 'In an envelope, not counted' : null
}
