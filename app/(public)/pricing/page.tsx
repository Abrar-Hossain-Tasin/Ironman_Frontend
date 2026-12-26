import type { Metadata } from 'next'
import { PublicPage } from '@/components/layout/public-page'
import { PublicPrices } from '@/components/public/public-prices'

export const metadata: Metadata = {
  title: 'Prices · IRONMAN Laundry',
  description: 'Price list for washing, ironing and dry cleaning at IRONMAN Laundry.'
}

export default function PricingPage() {
  return (
    <PublicPage title="Prices" text="Prices are per piece. You see the total before you book.">
      <PublicPrices />
    </PublicPage>
  )
}
