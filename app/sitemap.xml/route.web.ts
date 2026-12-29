import { appFile } from '@/lib/app-file'
import { addressNow } from '@/lib/site-address'

export const dynamic = 'force-dynamic'

const pages = ['/', '/pricing', '/track', '/register', '/legal/terms', '/legal/privacy', '/legal/refund-policy', ...(appFile ? ['/app'] : [])]
const safe = (text: string) => text.replace(/[<>&"']/g, (sign) => `&#${sign.charCodeAt(0)};`)

/** The pages that everybody can see. */
export async function GET() {
  const address = safe(await addressNow())
  const urls = pages.map((page) => `<url><loc>${address}${page}</loc></url>`).join('')
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
