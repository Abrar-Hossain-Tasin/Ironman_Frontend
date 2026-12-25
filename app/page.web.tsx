import { LandingPage } from '@/components/public/landing-page'
import { API_URL } from '@/lib/api-base'
import { loadLanding } from '@/lib/landing'

/** Longer than this nobody looks at an empty page. */
const PATIENCE = 1500

async function ask<T>(path: string): Promise<T> {
  // The short way inside, if there is one: see the rewrites in next.config.mjs
  const backend = process.env.BACKEND_URL ? `${process.env.BACKEND_URL}/api/v1` : API_URL
  const response = await fetch(backend + path, { cache: 'no-store', signal: AbortSignal.timeout(PATIENCE) })
  if (!response.ok) throw new Error(`${path} answered ${response.status}`)
  return response.json()
}

/** The slides, the news and the prices are in the page already when it arrives. */
export default async function HomePage() {
  return <LandingPage given={await loadLanding(ask).catch(() => null)} />
}
