import { PriceList } from '@/components/admin/price-list'

export const metadata = {
  title: 'Price list — IRONMAN Laundry'
}

/** Without the menu, so that only the list is on the paper. */
export default function PriceListPage() {
  return <PriceList />
}
