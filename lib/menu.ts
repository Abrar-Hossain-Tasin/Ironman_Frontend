import { isApp } from '@/lib/phone'
import type { Right, UserSummary } from '@/types'

type MenuItem = { href: string; label: string; icon: string; right?: Right }

const customerMenu: MenuItem[] = [
  { href: '/customer/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
  { href: '/customer/orders/new', label: 'New Order', icon: 'PackageCheck' },
  { href: '/customer/orders', label: 'Orders', icon: 'ListChecks' },
  { href: '/customer/profile', label: 'Profile', icon: 'UserRound' }
]

const account: MenuItem = { href: '/account', label: 'My account', icon: 'UserRound' }

const deliveryMenu: MenuItem[] = [{ href: '/delivery/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' }, { href: '/delivery/cash', label: 'My cash', icon: 'Banknote' }, account]

const shopMenu: MenuItem[] = [{ href: '/worker/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' }, account]

const officeMenu: MenuItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
  { href: '/decisions', label: 'To decide', icon: 'ListChecks', right: 'DECIDE' },
  { href: '/admin/orders/new', label: 'Order by phone', icon: 'Phone', right: 'BOOK_FOR_CALLER' },
  { href: '/admin/problems', label: 'Problems', icon: 'AlertOctagon', right: 'PROBLEMS' },
  { href: '/money', label: 'Money', icon: 'Banknote', right: 'SEE_MONEY' },
  { href: '/admin/orders', label: 'Orders', icon: 'ListChecks' },
  { href: '/admin/assignments', label: 'Plan visits', icon: 'Truck', right: 'PLAN_WORK' },
  { href: '/admin/phones', label: 'Phones', icon: 'Smartphone', right: 'PLAN_WORK' },
  { href: '/worker/dashboard', label: 'Shop', icon: 'Shirt', right: 'LEAD_SHOP' },
  { href: '/admin/pieces', label: 'All pieces', icon: 'Shirt', right: 'SEE_PLACES' },
  { href: '/admin/areas', label: 'Areas and times', icon: 'MapPin', right: 'AREAS' },
  { href: '/admin/customers', label: 'Customers', icon: 'UserRound', right: 'CUSTOMERS' },
  { href: '/admin/staff', label: 'Staff', icon: 'UserRound', right: 'STAFF_ACCOUNTS' },
  { href: '/admin/coupons', label: 'Coupons', icon: 'WalletCards', right: 'COUPONS' },
  { href: '/admin/issues', label: 'Customer reports', icon: 'AlertOctagon', right: 'CLAIMS' },
  { href: '/admin/payments', label: 'Payments', icon: 'WalletCards', right: 'CHECK_PAYMENTS' },
  { href: '/admin/cash', label: 'Cash', icon: 'Banknote', right: 'CASH' },
  { href: '/admin/expenses', label: 'Expenses', icon: 'WalletCards', right: 'EXPENSES' },
  { href: '/admin/wages', label: 'Wages', icon: 'WalletCards', right: 'SEE_PAY' },
  { href: '/admin/refunds', label: 'Refunds', icon: 'WalletCards', right: 'REFUNDS' },
  { href: '/admin/pricing', label: 'Prices', icon: 'WalletCards', right: 'PRICES' },
  { href: '/admin/ironing', label: 'Ironing', icon: 'Shirt', right: 'SEE_PAY' },
  { href: '/admin/reports', label: 'Reports', icon: 'PackageCheck', right: 'REPORTS' },
  { href: '/admin/history', label: 'Who changed what', icon: 'History', right: 'HISTORY' },
  { href: '/admin/messages', label: 'Messages', icon: 'Mail', right: 'CUSTOMERS' },
  { href: '/admin/broadcasts', label: 'Broadcasts', icon: 'Send', right: 'NEWS' },
  account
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

export function homeOf(user: UserSummary) {
  return menuOf(user)[0]?.href ?? '/'
}
