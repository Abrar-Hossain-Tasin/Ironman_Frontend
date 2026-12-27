'use client'

import { NextIntlClientProvider } from 'next-intl'
import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { NamesInBangla } from '@/components/names-in-bangla'
import { CookieConsentBanner } from '@/components/cookie-consent-banner'
import { PwaRegister } from '@/components/pwa-register'
import { Messages } from '@/components/ui/messages'
import { ShopProvider } from '@/components/shop-provider'
import { whenLanguageChanges } from '@/lib/language'
import { TitleInWords } from '@/lib/page-title'
import type { ShopFace } from '@/types/shop'

type AppProvidersProps = {
  children: ReactNode
  locale: string
  messages: Record<string, unknown>
  shop: ShopFace | null
}

export function AppProviders({ children, locale, messages, shop }: AppProvidersProps) {
  const router = useRouter()
  // The texts come from the server, so it has to send the page again. A little later, because after signing in
  // the way to the first page begins at the same moment, and it must not get lost
  useEffect(() => whenLanguageChanges(() => window.setTimeout(router.refresh, 100)), [router])

  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Dhaka">
      <ShopProvider given={shop} />
      <NamesInBangla />
      <TitleInWords />
      {children}
      <CookieConsentBanner />
      <PwaRegister />
      <Messages />
    </NextIntlClientProvider>
  )
}
