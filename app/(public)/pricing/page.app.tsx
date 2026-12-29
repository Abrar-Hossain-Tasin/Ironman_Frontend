import { PublicPage } from '@/components/layout/public-page'
import { OwnText } from '@/components/own-text'
import { PublicPrices } from '@/components/public/public-prices'
import { pageMeta } from '@/lib/page-meta'

export const generateMetadata = pageMeta('Prices')

export default function PricingPage() {
  return (
    <PublicPage title="Prices" text={<OwnText of="prices.text" />}>
      <PublicPrices />
    </PublicPage>
  )
}
