'use client'

import { useEffect } from 'react'
import { useLocale } from 'next-intl'
import { useShop } from '@/lib/shop'
import { nameOf } from '@/lib/shop-name'
import { say } from '@/lib/words/words'

const BETWEEN = ' · '

/** The title of a page behind the sign-in. Without it every tab of the browser has the same name. */
export function usePageTitle(title: string) {
  const language = useLocale()
  const name = nameOf(useShop(), language)
  const said = say(title, language)
  // At once in the language of the reader: Next.js reads this title out loud when the page changes
  useEffect(() => {
    document.title = said + BETWEEN + name
  }, [said, name])
}

/** The pages write their title in English. In the browser it stands in the language of the reader, and is read out first. */
export function TitleInWords() {
  const language = useLocale()
  const shop = useShop()
  useEffect(() => {
    const names = [nameOf(shop, 'en'), nameOf(shop, 'bn')]
    let english = document.title
    let shown = ''
    function speak() {
      if (document.title === shown) return
      english = document.title
      shown = english.split(BETWEEN).map((part) => (names.includes(part) ? nameOf(shop, language) : say(part, language))).join(BETWEEN)
      if (document.title !== shown) document.title = shown
    }
    speak()
    const watcher = new MutationObserver(speak)
    watcher.observe(document.head, { childList: true, characterData: true, subtree: true })
    return () => {
      watcher.disconnect()
      if (document.title === shown) document.title = english
    }
  }, [language, shop])
  return null
}
