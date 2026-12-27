import { useSyncExternalStore } from 'react'
import { useLocale } from 'next-intl'
import { API_URL } from '@/lib/api-base'
import { recall, remember } from '@/lib/memory'
import { nameOf } from '@/lib/shop-name'
import type { ShopFace } from '@/types/shop'

export { inLanguage, nameOf } from '@/lib/shop-name'

const KEPT = 'ironman-shop'

const listeners = new Set<() => void>()
let now: ShopFace | null = null

/** Null: nothing is known yet, so everything is shown as the pages bring it. */
export const shopNow = () => now

export function learnShop(shop: ShopFace | null) {
  if (!shop || JSON.stringify(shop) === JSON.stringify(now)) return
  now = shop
  listeners.forEach((listener) => listener())
}

function whenShopChanges(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useShop = () => useSyncExternalStore(whenShopChanges, shopNow, shopNow)

/** The app keeps it, so that its name and colours are there without internet too. */
export const keepShop = (shop: ShopFace) => remember(KEPT, JSON.stringify(shop))

export function readKeptShop() {
  try {
    learnShop(JSON.parse(recall(KEPT) ?? 'null'))
  } catch {
    // Not readable. The next answer of the backend takes its place
  }
}

export function useShopName() {
  return nameOf(useShop(), useLocale())
}

export const logoUrl = (id: string) => `${API_URL}/services/shop/logos/${id}`

/** What was seen on a piece, by its name in the list of the shop. */
export const markName = (code: string) => now?.marks.find((mark) => mark.code === code)?.name ?? markNames[code] ?? code

/** Without internet, and before the first answer of the backend. */
const markNames: Record<string, string> = {
  old_stain: 'Old stain',
  burn: 'Burn mark',
  hole: 'Hole',
  missing_button: 'Button missing',
  tear: 'Tear',
  faded: 'Faded',
  other: 'Something else'
}

/** What can be chosen today. */
export const marksToChoose = (): [string, string][] => (now ? now.marks.filter((mark) => mark.offered).map((mark) => [mark.code, mark.name]) : Object.entries(markNames))
