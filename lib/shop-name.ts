import type { ShopFace } from '@/types/shop'

/** The name on every page as long as the owner has written no other. */
const STANDARD_NAME = 'IRONMAN Laundry'

/** In the language of the reader. What is missing in it is shown in the other one. */
export const inLanguage = (language: string, english: string | null | undefined, bangla: string | null | undefined) => (language === 'bn' ? bangla || english : english || bangla) || null

export const nameOf = (shop: ShopFace | null, language: string) => inLanguage(language, shop?.name, shop?.nameBn) ?? STANDARD_NAME
