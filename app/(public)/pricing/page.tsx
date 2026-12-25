import type { Metadata } from 'next'
import { PublicPage } from '@/components/layout/public-page'
import { PublicPrices } from '@/components/public/public-prices'

export const metadata: Metadata = {
  title: 'Prices · IRONMAN Laundry',
  description: 'What washing, ironing and dry cleaning cost for each piece at IRONMAN Laundry.'
}

export default function PricingPage() {
  return (
    <PublicPage title="Prices" text="For each piece. You see the total before you book.">
      <PublicPrices />
    </PublicPage>
  )
}
