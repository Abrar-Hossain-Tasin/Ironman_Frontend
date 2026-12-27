'use client'

import { useLocale } from 'next-intl'
import { useShop } from '@/lib/shop'
import { siteTexts, type SiteTextKey } from '@/lib/site-texts'

/** A text of the website. The office may have written its own, and else it is the one of the pages, which has its Bangla like every other. */
export function OwnText({ of }: { of: SiteTextKey }) {
  const own = useShop()?.texts[of]
  const words = useLocale() === 'bn' ? own?.bangla : own?.english
  return words ? <span translate="no">{words}</span> : <>{siteTexts[of]}</>
}

/** Whether the office shows this part of the page. */
export function useIsShown() {
  const texts = useShop()?.texts
  return (key: string) => texts?.[key]?.shown !== false
}
