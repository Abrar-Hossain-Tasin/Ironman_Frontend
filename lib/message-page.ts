import { menuOf, orderPage } from '@/lib/menu'
import type { MessageKind, UserSummary } from '@/types'

type Message = {
  /** Empty: an old message, from before the backend wrote this down. */
  kind?: MessageKind | null
  order?: string | null
}

/** Where the office does something about a message. Of two pages the first one that the person has, for example the app knows only "Money". */
const officePages: Partial<Record<MessageKind, string[]>> = {
  decide: ['/decisions'],
  pay_later: ['/decisions'],
  complaint: ['/admin/issues'],
  give_back: ['/admin/refunds'],
  credit: ['/admin/refunds'],
  to_check: ['/admin/payments'],
  cash: ['/admin/cash', '/money'],
  staff_pay: ['/admin/wages'],
  late_tap: ['/admin/phones']
}

/**
 * The page that a tap on a message opens: the order, or the list where this person has something to do about it.
 * Null: the message says everything, or this person has no page for it here.
 */
export function messagePage({ kind, order }: Message, user: UserSummary): string | null {
  const rights = user.rights ?? []
  const at = (page: string) => (order ? `${page}?order=${order}` : page)
  if (kind === 'news') return null
  if (rights.includes('BOOK')) return order ? orderPage(order) : kind === 'account' ? '/customer/profile' : null
  if (kind === 'account' || kind === 'wage') return '/account'

  if (rights.includes('SEE_ALL_ORDERS')) {
    const menu = menuOf(user).map((item) => item.href)
    const page = kind && officePages[kind]?.find((one) => menu.includes(one))
    if (page) return at(page)
    if (order) return menu.includes('/admin/orders') ? `/admin/orders/${order}` : null
    return kind === 'visits' && menu.includes('/admin/assignments') ? '/admin/assignments' : null
  }
  if (rights.includes('DELIVER')) return kind === 'cash' ? '/delivery/cash' : at('/delivery/dashboard')
  // The clothes of a new order are not in the shop yet, so no list there has it
  return rights.includes('SHOP_WORK') && kind !== 'booked' ? at('/worker/dashboard') : null
}
