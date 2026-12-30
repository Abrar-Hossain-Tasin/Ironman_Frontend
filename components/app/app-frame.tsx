'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { NextIntlClientProvider } from 'next-intl'
import { UpdateNotice } from '@/components/app/update-notice'
import { NamesInBangla } from '@/components/names-in-bangla'
import { ShopProvider } from '@/components/shop-provider'
import { Messages } from '@/components/ui/messages'
import { watchForUpdate } from '@/lib/app-update'
import { useAuthStore } from '@/lib/auth-store'
import { languageNow, whenLanguageChanges } from '@/lib/language'
import { homeOf } from '@/lib/menu'
import { listenToBackButton } from '@/lib/phone'
import { askForMessages } from '@/lib/push'
import { watchWhileClosed } from '@/lib/update-watch'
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
  useEffect(
    () =>
      listenToBackButton(() => {
        const { user, accessToken } = useAuthStore.getState()
        // In the app every address ends with a slash
        return Boolean(user && accessToken) && !new URLSearchParams(window.location.search).has('page') && window.location.pathname.replace(/\/$/, '') === homeOf(user!)
      }),
    []
  )
  useEffect(watchForUpdate, [])
  useEffect(() => {
    // One after the other, because both may ask whether the phone may show notifications
    if (user) void askForMessages(user, router.push).catch(() => {}).then(watchWhileClosed).catch(() => {})
    // Once for every person, and not again when something about the person changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  return (
    <NextIntlClientProvider locale={language} messages={texts[language]} timeZone="Asia/Dhaka">
      <ShopProvider />
      <NamesInBangla />
      <UpdateNotice>
        {children}
        <Messages />
      </UpdateNotice>
    </NextIntlClientProvider>
  )
}
