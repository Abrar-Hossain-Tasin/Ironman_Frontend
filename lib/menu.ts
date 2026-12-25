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

const deliveryMenu: MenuItem[] = [{ href: '/delivery/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' }, { href: '/delivery/cash', label: 'My cash', icon: 'Banknote' }, account]

const shopMenu: MenuItem[] = [{ href: '/worker/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' }, account]

const officeMenu: MenuItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: 'LayoutDashboard', section: 'Today' },
  { href: '/decisions', label: 'To decide', icon: 'Scale', right: 'DECIDE', section: 'Today' },
  { href: '/admin/problems', label: 'Problems', icon: 'TriangleAlert', right: 'PROBLEMS', section: 'Today' },
  { href: '/admin/orders', label: 'Orders', icon: 'ListChecks', section: 'Today' },
  { href: '/admin/orders/new', label: 'Order by phone', icon: 'PhoneCall', right: 'BOOK_FOR_CALLER', section: 'Today' },

  { href: '/admin/assignments', label: 'Plan visits', icon: 'Truck', right: 'PLAN_WORK', section: 'Pickup and return' },
  { href: '/admin/phones', label: 'Phones', icon: 'Smartphone', right: 'PLAN_WORK', section: 'Pickup and return' },
  { href: '/admin/areas', label: 'Areas and times', icon: 'MapPin', right: 'AREAS', section: 'Pickup and return' },

  { href: '/worker/dashboard', label: 'Shop', icon: 'Store', right: 'LEAD_SHOP', section: 'In the shop' },
  { href: '/admin/pieces', label: 'All pieces', icon: 'Shirt', right: 'SEE_PLACES', section: 'In the shop' },
  { href: '/admin/ironing', label: 'Ironing', icon: 'Iron', right: 'SEE_PAY', section: 'In the shop' },

  { href: '/admin/customers', label: 'Customers', icon: 'UsersRound', right: 'CUSTOMERS', section: 'Customers' },
  { href: '/admin/issues', label: 'Customer reports', icon: 'MessageSquareWarning', right: 'CLAIMS', section: 'Customers' },
  { href: '/admin/messages', label: 'Messages', icon: 'Mail', right: 'CUSTOMERS', section: 'Customers' },

  { href: '/admin/landing', label: 'Landing page', icon: 'PanelTop', right: 'NEWS', section: 'Offers and news' },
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
  { href: '/admin/history', label: 'Who changed what', icon: 'History', right: 'HISTORY', section: 'Accounts' },
  { ...account, section: 'Accounts' }
]

/** The page of one order of a customer. */
export function orderPage(id: string) {
  return isApp ? `/customer/orders/view?id=${id}` : `/customer/orders/${id}`
}

/** Only what the person may open. The first page is their home. The admin panel is not in the app. */
export function menuOf(user: UserSummary | null): MenuItem[] {
  const rights = user?.rights ?? []
  if (rights.includes('BOOK')) return customerMenu
  if (rights.includes('SEE_ALL_ORDERS')) return officeMenu.filter((item) => (!item.right || rights.includes(item.right)) && !(isApp && item.href.startsWith('/admin')))
  if (rights.includes('DELIVER')) return deliveryMenu
  if (rights.includes('SHOP_WORK')) return shopMenu
  return []
}

/** So many entries stand side by side at the bottom of a phone. More than that need a menu to open. */
export function fitsInDock(menu: MenuItem[]) {
  return menu.length <= 5
}

export function homeOf(user: UserSummary) {
  return menuOf(user)[0]?.href ?? '/'
}
