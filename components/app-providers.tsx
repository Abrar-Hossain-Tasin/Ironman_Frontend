'use client'

import { NextIntlClientProvider } from 'next-intl'
import { Toaster } from 'sonner'
import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { NamesInBangla } from '@/components/names-in-bangla'
import { CookieConsentBanner } from '@/components/cookie-consent-banner'
import { PwaRegister } from '@/components/pwa-register'
import { whenLanguageChanges } from '@/lib/language'

type AppProvidersProps = {
  children: ReactNode
  locale: string
  messages: Record<string, unknown>
}

export function AppProviders({ children, locale, messages }: AppProvidersProps) {
  const router = useRouter()
  // The texts come from the server, so it has to send the page again
  useEffect(() => whenLanguageChanges(router.refresh), [router])

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <NamesInBangla />
      {children}
      <CookieConsentBanner />
      <PwaRegister />
      <Toaster position="top-right" richColors closeButton />
    </NextIntlClientProvider>
  )
}
