import { API_URL } from '@/lib/api-base'
import { endpoints } from '@/lib/api'
import { today } from '@/lib/days'
import { recall, remember } from '@/lib/memory'
import { isApp } from '@/lib/phone'
import type { Announcement, AreaResponse, ClothingType, DayResponse, HeroSlide, LandingResponse, OfficeAnnouncement, OfficeLanding, OfficeSlide, PricingCell, ServiceCategory, ShopNumbersResponse } from '@/types'

export type LandingData = LandingResponse & {
  categories: ServiceCategory[]
  clothingTypes: ClothingType[]
  pricing: PricingCell[]
  areas: AreaResponse[]
  days: DayResponse[]
  numbers: ShopNumbersResponse
}

/** Everything that the landing page shows. The server of the website asks for it, and the browser if that did not work. */
export async function loadLanding(ask: <T>(path: string) => Promise<T>): Promise<LandingData> {
  const [landing, categories, clothingTypes, pricing, areas, days, numbers] = await Promise.all([
    ask<LandingResponse>(endpoints.landing),
    ask<ServiceCategory[]>(endpoints.categories),
    ask<ClothingType[]>(endpoints.clothingTypes),
    ask<PricingCell[]>(endpoints.pricing),
    ask<AreaResponse[]>(endpoints.areas),
    ask<DayResponse[]>(endpoints.days(undefined, 7)),
    ask<ShopNumbersResponse>(endpoints.shopNumbers)
  ])
  return { ...landing, categories, clothingTypes, pricing, areas, days, numbers }
}

export type PriceList = Pick<LandingData, 'categories' | 'clothingTypes' | 'pricing' | 'numbers' | 'areas'>

export async function loadPrices(ask: <T>(path: string) => Promise<T>): Promise<PriceList> {
  const [categories, clothingTypes, pricing, numbers, areas] = await Promise.all([
    ask<ServiceCategory[]>(endpoints.categories),
    ask<ClothingType[]>(endpoints.clothingTypes),
    ask<PricingCell[]>(endpoints.pricing),
    ask<ShopNumbersResponse>(endpoints.shopNumbers),
    ask<AreaResponse[]>(endpoints.areas)
  ])
  return { categories, clothingTypes, pricing, numbers, areas }
}

/** The top of the page while the backend is away, or if the office has switched every slide or the whole hero off. */
export const firstSlide: HeroSlide = {
  id: 'first',
  title: 'Professional laundry care,',
  titleBn: 'পেশাদার লন্ড্রি সেবা,',
  titleEnd: 'delivered to your door',
  titleEndBn: 'আপনার দোরগোড়ায়',
  text: 'Book a pickup online. We collect, clean, press and return your clothes, and you can follow your order at every step.',
  textBn: 'অনলাইনে পিকআপ বুক করুন। আমরা কাপড় সংগ্রহ করে যত্নের সঙ্গে ধুয়ে, ইস্ত্রি করে পৌঁছে দিই। প্রতিটি ধাপে অর্ডারের অবস্থা দেখতে পারবেন।',
  drawing: 'iron',
  pictureId: null,
  wholePicture: false
}

export const pictureUrl = (id: string) => `${API_URL}/services/landing/pictures/${id}`

type Written = Pick<Announcement, 'title' | 'titleBn' | 'text' | 'textBn'>

/** What the office has written, in the language of the reader. What is missing in it is shown in the other one. A design of the shop may have no words at all. */
export function written({ title, titleBn, text, textBn }: Written, language: string) {
  return language === 'bn' ? { title: titleBn ?? title, text: textBn ?? text } : { title: title ?? titleBn, text: text ?? textBn }
}

/** Every price with its cloth and its kind of work, in the order of the office. */
export function pricesOf({ categories, clothingTypes, pricing }: Pick<LandingData, 'categories' | 'clothingTypes' | 'pricing'>) {
  return categories.flatMap((work) =>
    clothingTypes.flatMap((cloth) => {
      const cell = pricing.find((one) => one.serviceCategoryId === work.id && one.clothingTypeId === cloth.id)
      return cell ? [{ work, cloth, price: cell.price }] : []
    })
  )
}

/** So many prices for a short list, in their order. The lowest one is always among them, because "From" stands above the list. */
export function shortPrices<T extends { price: number }>(prices: T[], most: number) {
  const lowest = prices.reduce((one, other) => (other.price < one.price ? other : one), prices[0])
  const first = prices.slice(0, most)
  return !lowest || first.some(({ price }) => price === lowest.price) ? first : [...first.slice(0, -1), lowest]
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

/** For the banner of the app. A slide without a word and without a picture has nothing to show there. */
export const bannersOf = ({ heroShown, slides, announcements }: LandingResponse) => ({
  offers: announcements.filter((one) => one.kind !== 'notice' && stillRuns(one)),
  slides: heroShown ? slides.filter((one) => one.titleBn || one.title || one.pictureId) : []
})

// ── Why customers do not see something, for the office ───────────────────

/** So many slides the backend sends while the hero moves, see LandingService. */
const MOST_SLIDES = 6

/** @param slide as it will be saved. A new one comes last */
export function whySlideHidden(slide: Pick<OfficeSlide, 'id' | 'active'>, { heroShown, heroMoves, slides }: Pick<OfficeLanding, 'heroShown' | 'heroMoves' | 'slides'>) {
  if (!slide.active) return 'off'
  if (!heroShown) return 'heroOff'
  const place = slides.findIndex((one) => one.id === slide.id)
  const before = slides.slice(0, place < 0 ? undefined : place).filter((one) => one.active).length
  if (!heroMoves) return before ? 'notFirst' : null
  return before >= MOST_SLIDES ? 'tooMany' : null
}

export function whyNewsHidden({ active, firstDay, lastDay }: Pick<OfficeAnnouncement, 'active' | 'firstDay' | 'lastDay'>) {
  if (!active) return 'off'
  if (lastDay && lastDay < today()) return 'over'
  return firstDay > today() ? 'coming' : null
}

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
