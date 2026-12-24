'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { NextIntlClientProvider } from 'next-intl'
import { Toaster } from 'sonner'
import { languageNow, whenLanguageChanges } from '@/lib/language'
import { listenToBackButton } from '@/lib/phone'
import bangla from '@/messages/bn.json'
import english from '@/messages/en.json'

const texts = { en: english, bn: bangla }

/** What stands around every page of the app: language, messages on the screen and Android's back button. */
export function AppFrame({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<'en' | 'bn'>('en')

  useEffect(() => {
    const read = () => {
      setLanguage(languageNow())
      document.documentElement.lang = languageNow()
    }
    read()
    return whenLanguageChanges(read)
  }, [])
  useEffect(listenToBackButton, [])

  return (
    <NextIntlClientProvider locale={language} messages={texts[language]} timeZone="Asia/Dhaka">
      {children}
      <Toaster position="top-center" richColors closeButton />
    </NextIntlClientProvider>
  )
}
