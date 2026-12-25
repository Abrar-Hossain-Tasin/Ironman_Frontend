'use client'

import { Languages } from 'lucide-react'
import { useLocale } from 'next-intl'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { chooseLanguage } from '@/lib/language'
import { cn } from '@/lib/utils'

/** Shows the other language in its own letters, so that everybody finds the own one. */
export function LanguageToggle({ className }: { className?: string }) {
  const locale = useLocale()
  const { user, setUser } = useAuthStore()
  const next = locale === 'bn' ? 'en' : 'bn'

  function switchLanguage() {
    chooseLanguage(next)
    if (!user) return
    // Messages and the receipt come in the same language, and the other phones know it too
    setUser({ ...user, language: next })
    apiFetch('/users/me/language', { method: 'PUT', body: { language: next } }).catch(() => {})
  }

  return (
    <button type="button" onClick={switchLanguage} lang={next} translate="no" className={cn('btn-plain px-4', className)}>
      <Languages className="h-4 w-4" aria-hidden />
      {next === 'en' ? 'English' : 'বাংলা'}
    </button>
  )
}
