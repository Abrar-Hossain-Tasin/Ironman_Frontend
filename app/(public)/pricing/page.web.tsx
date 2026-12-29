import { PublicPage } from '@/components/layout/public-page'
import { OwnText } from '@/components/own-text'
import { PublicPrices } from '@/components/public/public-prices'
import { loadPrices } from '@/lib/landing'
import { pageMeta } from '@/lib/page-meta'
import { askBackend } from '@/lib/shop-server'

export const generateMetadata = pageMeta('Prices', 'Price list for washing, ironing and dry cleaning.')

/** The prices are in the page already when it arrives. */
export default async function PricingPage() {
  return (
    <PublicPage title="Prices" text={<OwnText of="prices.text" />}>
      <PublicPrices given={await loadPrices(askBackend).catch(() => null)} />
    </PublicPage>
  )
}
