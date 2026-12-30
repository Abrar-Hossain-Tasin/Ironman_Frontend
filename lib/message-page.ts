import { does, menuOf, officeOrderPage, orderPage, worksInShop } from '@/lib/menu'
import type { MessageKind, UserSummary } from '@/types'

type Message = {
  /** Empty: an old message, from before the backend wrote this down. */
  kind?: MessageKind | null
  order?: string | null
  /** The single piece of this order, if it is about one. */
  piece?: string | null
  /** The first message of a new customer, who wants to book now. */
  isWelcome?: boolean
}

/** Where the office does something about a message. Of two pages the first one that the person has, for example "Money" without the right to count cash. */
const officePages: Partial<Record<MessageKind, string[]>> = {
  decide: ['/decisions'],
  pay_later: ['/decisions'],
  complaint: ['/admin/issues'],
  give_back: ['/admin/refunds'],
  credit: ['/admin/refunds'],
  to_check: ['/admin/payments'],
  cash: ['/admin/cash', '/money'],
  staff_pay: ['/admin/wages'],
  late_tap: ['/admin/phones'],
  no_place: ['/admin/ways', '/admin/assignments']
}

/** What a delivery man hears about. Everything else is about the clothes in the shop. */
const ofTheRoad: MessageKind[] = ['visits', 'bag', 'payment', 'new_time']

/**
 * The page that a tap on a message opens: the order, or the list where this person has something to do about it.
 * Null: the message says everything, or this person has no page for it.
 */
export function messagePage({ kind, order, piece, isWelcome }: Message, user: UserSummary): string | null {
  const rights = user.rights ?? []
  const at = (page: string) => (order ? `${page}?order=${order}` : page)
  if (kind === 'news') return null
  if (rights.includes('BOOK')) return order ? orderPage(order) : kind === 'account' ? (isWelcome ? '/customer/orders/new' : '/customer/profile') : null
  if (kind === 'account' || kind === 'wage') return '/account'

  const menu = menuOf(user).map((item) => item.href)
  const page = kind && officePages[kind]?.find((one) => menu.includes(one))
  if (page) return at(page)

  // Somebody with several roles comes to the list of the work that the message is about
  const [delivers, inShop] = [does(user, 'DELIVER'), worksInShop(user)]
  if (delivers && kind === 'cash') return '/delivery/cash'
  if (delivers && kind === 'visits' && order) return at('/delivery/dashboard')
  if (inShop && (kind === 'ironing' || kind === 'stain')) return piece ? `/worker/dashboard?piece=${piece}` : at('/worker/dashboard')
  if (order && menu.includes('/admin/orders')) return officeOrderPage(order)
  if (kind === 'visits' && menu.includes('/admin/assignments')) return '/admin/assignments'
  if (delivers && (!inShop || !kind || ofTheRoad.includes(kind))) return at('/delivery/dashboard')
  // The clothes of a new order are not in the shop yet, so no list there has it
  return inShop && kind !== 'booked' ? at('/worker/dashboard') : null
}
