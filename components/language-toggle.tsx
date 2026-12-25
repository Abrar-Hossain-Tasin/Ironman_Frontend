'use client'

import { Languages } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { chooseLanguage } from '@/lib/language'

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const locale = useLocale()
  const { user, setUser } = useAuthStore()
  const t = useTranslations('language')
  const nextLocale = locale === 'bn' ? 'en' : 'bn'

  function switchLanguage() {
    chooseLanguage(nextLocale)
    if (!user) return
    // Messages and the receipt come in the same language, and the other phones know it too
    setUser({ ...user, language: nextLocale })
    apiFetch('/users/me/language', { method: 'PUT', body: { language: nextLocale } }).catch(() => {})
  }

  return (
    <button
      type="button"
      onClick={switchLanguage}
      className="tap-target focus-ring inline-flex items-center justify-center gap-2 rounded-lg border border-current/20 px-3 py-2 text-xs font-bold uppercase tracking-wide"
      aria-label={t('switchTo', { locale: nextLocale === 'bn' ? 'Bangla' : 'English' })}
      title={t('switchTo', { locale: nextLocale === 'bn' ? 'Bangla' : 'English' })}
    >
      <Languages className="h-4 w-4" aria-hidden />
      {compact ? locale.toUpperCase() : t(locale === 'bn' ? 'bangla' : 'english')}
    </button>
  )
}
