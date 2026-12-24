import { ApiError } from '@/lib/api'
import { forgetCopy, readCopy, saveCopy } from '@/lib/saved-copy'
import type { OrderResponse, OrderSearchResponse } from '@/types'

/** The last orders of a customer stay on the phone until signing out: when somebody comes, and what is due. */
const NAME = 'my-orders'

export const keepOrders = (userId: string, found: OrderSearchResponse) => saveCopy(NAME, found, userId)

/** For a page that got no answer. */
export async function keptOrders(userId: string | undefined, err: unknown) {
  if (!userId || (err instanceof ApiError && err.status < 500)) return null
  return readCopy<OrderSearchResponse>(NAME, userId)
}

export async function keptOrder(userId: string | undefined, id: string, err: unknown): Promise<{ order: OrderResponse; savedAt: string } | null> {
  const copy = await keptOrders(userId, err)
  const order = copy?.value.content.find((one) => one.id === id)
  return copy && order ? { order, savedAt: copy.savedAt } : null
}

export const forgetOrders = () => forgetCopy(NAME)
