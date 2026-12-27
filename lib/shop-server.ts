import { cache } from 'react'
import { API_URL } from '@/lib/api-base'
import type { PolicyResponse, ShopFace } from '@/types/shop'

/** Longer than this nobody looks at an empty page. */
const PATIENCE = 1500
/** Every page needs the name and the colours, so the server asks for them only now and then. */
const FRESH = 1000

/** Asks the backend while a page of the website is made. Only for what everybody may see. */
export async function askBackend<T>(path: string): Promise<T> {
  // The short way inside, if there is one: see the rewrites in next.config.mjs
  const backend = process.env.BACKEND_URL ? `${process.env.BACKEND_URL}/api/v1` : API_URL
  const response = await fetch(backend + path, { cache: 'no-store', signal: AbortSignal.timeout(PATIENCE) })
  if (!response.ok) throw new Error(`${path} answered ${response.status}`)
  return response.json()
}

let kept: { shop: ShopFace | null; at: number } = { shop: null, at: 0 }

/** Null: the backend did not answer in time and never has. Then the browser asks again. */
export const shopOnServer = cache(async () => {
  if (Date.now() - kept.at > FRESH) {
    const shop = await askBackend<ShopFace>('/services/shop').catch(() => kept.shop)
    kept = { shop, at: Date.now() }
  }
  return kept.shop
})

export const policyOnServer = (name: string) => askBackend<PolicyResponse>(`/services/policies/${name}`).catch(() => null)
