import type { Metadata } from 'next'
import { OwnText } from '@/components/own-text'
import { PublicPage } from '@/components/layout/public-page'
import { PublicPrices } from '@/components/public/public-prices'

export const metadata: Metadata = {
  title: 'Prices',
  description: 'Price list for washing, ironing and dry cleaning.'
}

export default function PricingPage() {
  return (
    <PublicPage title="Prices" text={<OwnText of="prices.text" />}>
      <PublicPrices />
    </PublicPage>
  )
}
