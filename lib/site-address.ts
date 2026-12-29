import { headers } from 'next/headers'

/** The address of the shop, for example "https://www.shop.com". Without it the website still works, but search engines are asked to leave it out: a demo must not be found instead of the shop. */
export const publicAddress = process.env.SITE_URL?.trim().replace(/\/+$/, '') || null

/** The address that somebody has asked for. A shared link needs the whole address of its picture. */
export async function addressNow() {
  if (publicAddress) return publicAddress
  const asked = await headers()
  const host = asked.get('x-forwarded-host') ?? asked.get('host') ?? 'localhost:3000'
  return `${asked.get('x-forwarded-proto')?.split(',')[0] ?? (host.startsWith('localhost') ? 'http' : 'https')}://${host}`
}
