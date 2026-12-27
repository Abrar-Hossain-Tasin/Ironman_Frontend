import { LandingPage } from '@/components/public/landing-page'
import { loadLanding } from '@/lib/landing'
import { askBackend } from '@/lib/shop-server'

/** The slides, the news and the prices are in the page already when it arrives. */
export default async function HomePage() {
  return <LandingPage given={await loadLanding(askBackend).catch(() => null)} />
}
