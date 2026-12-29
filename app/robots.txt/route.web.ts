import { publicAddress } from '@/lib/site-address'

export const dynamic = 'force-dynamic'

const own = ['/admin', '/customer', '/delivery', '/worker', '/money', '/decisions', '/account', '/notifications', '/dashboard', '/api/']

/**
 * A route and not robots.ts, because the app must not get it. Without the address of the shop nothing more is kept away here,
 * because a shared link needs its picture. The pages themselves then say "noindex", see app/layout.web.tsx.
 */
export function GET() {
  const lines = ['User-Agent: *', 'Allow: /', ...own.map((path) => `Disallow: ${path}`), ...(publicAddress ? ['', `Sitemap: ${publicAddress}/sitemap.xml`] : [])]
  return new Response(`${lines.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
