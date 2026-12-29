import { isApp } from '@/lib/phone'
import type { Right, UserSummary } from '@/types'

/** An entry without a section stands in the section before it. */
export type MenuItem = { href: string; label: string; icon: string; right?: Right; section?: string }

const customerMenu: MenuItem[] = [
  { href: '/customer/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
  { href: '/customer/orders/new', label: 'New order', icon: 'PackagePlus' },
  { href: '/customer/orders', label: 'Orders', icon: 'ListChecks' },
  { href: '/customer/profile', label: 'Profile', icon: 'UserRound' }
]

const account: MenuItem = { href: '/account', label: 'My account', icon: 'UserRound' }

const myCash: MenuItem = { href: '/delivery/cash', label: 'My cash', icon: 'Banknote' }

const deliveryMenu: MenuItem[] = [{ href: '/delivery/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' }, myCash, account]

const shopMenu: MenuItem[] = [{ href: '/worker/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' }, account]

/** The same pages for somebody who has other work too. There "Dashboard" would not say which one. */
const myVisits: MenuItem = { href: '/delivery/dashboard', label: 'My visits', icon: 'Bike' }
const shop: MenuItem = { href: '/worker/dashboard', label: 'Shop', icon: 'Store', right: 'SHOP_WORK', section: 'In the shop' }

const officeMenu: MenuItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: 'LayoutDashboard', right: 'SEE_ALL_ORDERS', section: 'Today' },
  { href: '/decisions', label: 'To decide', icon: 'Scale', right: 'DECIDE', section: 'Today' },
  { href: '/admin/problems', label: 'Problems', icon: 'TriangleAlert', right: 'PROBLEMS', section: 'Today' },
  { href: '/admin/orders', label: 'Orders', icon: 'ListChecks', right: 'SEE_ALL_ORDERS', section: 'Today' },
  { href: '/admin/orders/new', label: 'Order by phone', icon: 'PhoneCall', right: 'BOOK_FOR_CALLER', section: 'Today' },

  { href: '/admin/assignments', label: 'Plan visits', icon: 'Truck', right: 'PLAN_WORK', section: 'Pickup and return' },
  { href: '/admin/ways', label: 'Follow the delivery men', icon: 'Route', right: 'SEE_WAYS', section: 'Pickup and return' },
  { href: '/admin/phones', label: 'Phones', icon: 'Smartphone', right: 'PLAN_WORK', section: 'Pickup and return' },
  { href: '/admin/areas', label: 'Areas and times', icon: 'MapPin', right: 'AREAS', section: 'Pickup and return' },

  shop,
  { href: '/admin/pieces', label: 'All pieces', icon: 'Shirt', right: 'SEE_PLACES', section: 'In the shop' },
  { href: '/admin/ironing', label: 'Ironing', icon: 'Iron', right: 'SEE_IRONING', section: 'In the shop' },

  { href: '/admin/customers', label: 'Customers', icon: 'UsersRound', right: 'CUSTOMERS', section: 'Customers' },
  { href: '/admin/issues', label: 'Customer reports', icon: 'MessageSquareWarning', right: 'CLAIMS', section: 'Customers' },
  { href: '/admin/messages', label: 'Messages', icon: 'Mail', right: 'CUSTOMERS', section: 'Customers' },

  { href: '/admin/landing', label: 'Landing page', icon: 'PanelTop', right: 'NEWS', section: 'Offers and news' },
  { href: '/admin/shop', label: 'Name and texts', icon: 'Palette', right: 'SHOP_FACE', section: 'Offers and news' },
  { href: '/admin/coupons', label: 'Coupons', icon: 'TicketPercent', right: 'COUPONS', section: 'Offers and news' },
  { href: '/admin/broadcasts', label: 'Broadcasts', icon: 'Send', right: 'NEWS', section: 'Offers and news' },
  { href: '/admin/pricing', label: 'Prices', icon: 'Tags', right: 'PRICES', section: 'Offers and news' },

  { href: '/money', label: 'Money', icon: 'Wallet', right: 'SEE_MONEY', section: 'Money' },
  { href: '/admin/payments', label: 'Payments', icon: 'CreditCard', right: 'CHECK_PAYMENTS', section: 'Money' },
  { href: '/admin/cash', label: 'Cash', icon: 'Banknote', right: 'CASH', section: 'Money' },
  { href: '/admin/expenses', label: 'Expenses', icon: 'Receipt', right: 'EXPENSES', section: 'Money' },
  { href: '/admin/wages', label: 'Wages', icon: 'HandCoins', right: 'SEE_PAY', section: 'Money' },
  { href: '/admin/refunds', label: 'Refunds and credits', icon: 'Undo2', right: 'REFUNDS', section: 'Money' },
  { href: '/admin/reports', label: 'Reports', icon: 'ChartColumn', right: 'REPORTS', section: 'Money' },

  { href: '/admin/staff', label: 'Staff', icon: 'UserRoundCog', right: 'STAFF_ACCOUNTS', section: 'Accounts' },
  { href: '/admin/history', label: 'Change history', icon: 'History', right: 'HISTORY', section: 'Accounts' }
]

/** The page of one order of a customer. */
export function orderPage(id: string) {
  return isApp ? `/customer/orders/view?id=${id}` : `/customer/orders/${id}`
}

/** The page of the shop has these too, so they do not make an office worker of somebody in the shop. */
const alsoInTheShop = ['/worker/dashboard', '/admin/pieces', '/admin/ironing']

/**
 * Whether this is really the work of the person. An owner may do everything, but gets visits and ironing only with a role
 * for it: nobody waits for an owner who never irons.
 */
export function does(user: UserSummary, right: Right) {
  return Boolean(user.rights?.includes(right)) && (user.role !== 'owner' || Boolean(user.work?.includes(right)))
}

/** Own work on the page of the shop. For an owner: only with a role for it. */
export const worksInShop = (user: UserSummary) => (user.role === 'owner' ? (['LEAD_SHOP', 'WASH', 'CONDITION', 'IRON', 'PACK', 'LIMITS'] as Right[]).some((right) => does(user, right)) : Boolean(user.rights?.includes('SHOP_WORK')))

/**
 * Only what the person may open, from all their roles together. The first page is their home. The admin panel is not in the app.
 * Who has only one kind of work gets the short menu for it.
 */
export function menuOf(user: UserSummary | null): MenuItem[] {
  const rights = user?.rights ?? []
  if (rights.includes('BOOK')) return customerMenu
  if (!user) return []
  const may = officeMenu.filter((item) => item.right && rights.includes(item.right))
  const delivers = does(user, 'DELIVER')
  const inShop = rights.includes('SHOP_WORK')
  // Before the pages that the app leaves out: also there somebody from the office is no shop worker
  const inOffice = may.some((item) => !alsoInTheShop.includes(item.href))
  const office = may.filter((item) => (inOffice || !inShop || item === shop) && !(isApp && item.href.startsWith('/admin')))

  if (!inOffice && delivers && !office.length) return deliveryMenu
  if (!inOffice && inShop && !delivers) return shopMenu
  const ownVisits = delivers ? [myVisits, myCash] : []
  if (!inOffice) return [...ownVisits, ...office, account].map((item) => ({ ...item, section: undefined }))
  // Who sees all orders begins with the day of the shop, and everybody else with the own work
  const end = { ...account, section: 'Accounts' }
  const own = ownVisits.map((item) => ({ ...item, section: 'My own work' }))
  if (!rights.includes('SEE_ALL_ORDERS')) return [...own, ...(inShop ? [shop] : []), ...office.filter((item) => item !== shop), end]
  const isToday = (item: MenuItem) => item.section === 'Today'
  return [...office.filter(isToday), ...own, ...office.filter((item) => !isToday(item)), end]
}

/** Pages of the office that the app leaves out. The page of the shop has two of them as well, those do not count. */
export const hasOfficePages = (user: UserSummary | null) =>
  officeMenu.some((item) => item.right && user?.rights?.includes(item.right) && item.href.startsWith('/admin') && !alsoInTheShop.includes(item.href))

/** So many entries stand side by side at the bottom of a phone. More than that need a menu to open. */
export function fitsInDock(menu: MenuItem[]) {
  return menu.length <= 5
}

export function homeOf(user: UserSummary) {
  return menuOf(user)[0]?.href ?? '/'
}
