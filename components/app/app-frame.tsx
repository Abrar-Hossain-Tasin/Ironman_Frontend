'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { NextIntlClientProvider } from 'next-intl'
import { Toaster } from 'sonner'
import { NamesInBangla } from '@/components/names-in-bangla'
import { useAuthStore } from '@/lib/auth-store'
import { languageNow, whenLanguageChanges } from '@/lib/language'
import { listenToBackButton } from '@/lib/phone'
import { askForMessages } from '@/lib/push'
import bangla from '@/messages/bn.json'
import english from '@/messages/en.json'

const texts = { en: english, bn: bangla }

/** What stands around every page of the app: language, messages on the screen and Android's back button. */
export function AppFrame({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<'en' | 'bn'>('bn')
  const user = useAuthStore((state) => state.user)
  const router = useRouter()

  useEffect(() => {
    const read = () => {
      setLanguage(languageNow())
      document.documentElement.lang = languageNow()
    }
    read()
    return whenLanguageChanges(read)
  }, [])
  useEffect(listenToBackButton, [])
  useEffect(() => {
    if (user) void askForMessages(user, router.push).catch(() => {})
    // Once for every person, and not again when something about the person changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  return (
    <NextIntlClientProvider locale={language} messages={texts[language]} timeZone="Asia/Dhaka">
      <NamesInBangla />
      {children}
      <Toaster position="top-center" richColors closeButton />
    </NextIntlClientProvider>
  )
}
