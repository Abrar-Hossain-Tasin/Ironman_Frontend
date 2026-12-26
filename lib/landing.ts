import { API_URL } from '@/lib/api-base'
import { endpoints } from '@/lib/api'
import { today } from '@/lib/days'
import { recall, remember } from '@/lib/memory'
import { isApp } from '@/lib/phone'
import type { Announcement, AreaResponse, ClothingType, DayResponse, HeroSlide, LandingResponse, PricingCell, ServiceCategory } from '@/types'

export type LandingData = LandingResponse & {
  categories: ServiceCategory[]
  clothingTypes: ClothingType[]
  pricing: PricingCell[]
  areas: AreaResponse[]
  days: DayResponse[]
}

/** Everything that the landing page shows. The server of the website asks for it, and the browser if that did not work. */
export async function loadLanding(ask: <T>(path: string) => Promise<T>): Promise<LandingData> {
  const [landing, categories, clothingTypes, pricing, areas, days] = await Promise.all([
    ask<LandingResponse>(endpoints.landing),
    ask<ServiceCategory[]>(endpoints.categories),
    ask<ClothingType[]>(endpoints.clothingTypes),
    ask<PricingCell[]>(endpoints.pricing),
    ask<AreaResponse[]>(endpoints.areas),
    ask<DayResponse[]>(endpoints.days(undefined, 7))
  ])
  return { ...landing, categories, clothingTypes, pricing, areas, days }
}

/** The top of the page while the backend is away, or if the office has switched every slide off. */
export const firstSlide: HeroSlide = {
  id: 'first',
  title: 'Professional laundry care,',
  titleBn: 'আপনার কাপড় ধুয়ে, ইস্ত্রি করে',
  titleEnd: 'delivered to your door',
  titleEndBn: 'আবার আপনার দরজায়',
  text: 'Book a pickup online. We collect, clean, press and return your clothes, and you can follow your order at every step.',
  textBn: 'আপনি শুধু বুক করুন, বাকি কাজ আমাদের। কাপড় কোথায় আছে, সব সময় দেখতে পাবেন।',
  drawing: 'iron',
  pictureId: null
}

export const pictureUrl = (id: string) => `${API_URL}/services/landing/pictures/${id}`

type Written = Pick<Announcement, 'title' | 'titleBn' | 'text' | 'textBn'>

/** What the office has written, in the language of the reader. Where the English is missing, the Bangla is shown. */
export function written({ title, titleBn, text, textBn }: Written, language: string) {
  return language === 'bn' ? { title: titleBn, text: textBn } : { title: title ?? titleBn, text: text ?? textBn }
}

export const nameIn = (one: { name: string; nameBn: string }, language: string) => (language === 'bn' ? one.nameBn : one.name)

/** "Bashundhara R/A: Block A to D · Block E to H", so a part of the town is named only once. */
export function townsOf(areas: string[]) {
  const towns = new Map<string, string[]>()
  for (const area of areas) {
    const [town, ...rest] = area.split(', ')
    towns.set(town, [...(towns.get(town) ?? []), ...(rest.length ? [rest.join(', ')] : [])])
  }
  return [...towns].map(([town, parts]) => (parts.length ? `${town}: ${parts.join(' · ')}` : town))
}

// ── News that opens by itself ────────────────────────────────────────────

const SEEN = 'ironman-news'
/** The website shows it once for each visit, the app once for each announcement. */
const VISIT = isApp ? Infinity : 4 * 60 * 60 * 1000

/** After a change it counts as new. */
const keyOf = (one: Announcement) => `${one.id} ${one.changedAt}`

/** A page that stayed open, or that was kept for a time without internet, shows nothing that is over. */
export const stillRuns = (one: Announcement) => !one.lastDay || one.lastDay >= today()

export function unseen(all: Announcement[]) {
  const seen: Record<string, number> = JSON.parse(recall(SEEN) ?? '{}')
  return all.filter((one) => {
    const seenAt = seen[keyOf(one)]
    return one.opens && (seenAt === undefined || Date.now() - seenAt > VISIT)
  })
}

export function markSeen(all: Announcement[]) {
  remember(SEEN, JSON.stringify(Object.fromEntries(all.map((one) => [keyOf(one), Date.now()]))))
}
