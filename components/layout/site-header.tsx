'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Menu, UserRound, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { LanguageToggle } from '@/components/language-toggle'
import { Logo } from '@/components/layout/logo'
import { mainButton, plainButton } from '@/components/ui/form'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'
import { cn } from '@/lib/utils'

/** The bar of the pages that everybody can see. */
export function SiteHeader() {
  const t = useTranslations('common')
  // In the app every address ends with a slash
  const pathname = usePathname()?.replace(/(?<=.)\/$/, '')
  const user = useAuthStore((state) => state.user)
  const [isOpen, setIsOpen] = useState(false)
  const pages = [
    { href: '/', label: t('home') },
    { href: '/pricing', label: t('pricing') },
    { href: '/track', label: t('trackOrder') }
  ]
  const close = () => setIsOpen(false)
  const links = pages.map((page) => (
    <Link
      key={page.href}
      href={page.href}
      onClick={close}
      aria-current={pathname === page.href ? 'page' : undefined}
      className={cn('flex min-h-11 items-center rounded-2xl px-4 text-sm font-bold hover:text-ironman-red-dark', pathname === page.href && 'text-ironman-red-dark shadow-in-sm')}
    >
      {page.label}
    </Link>
  ))

  return (
    <header className="sticky top-[env(safe-area-inset-top)] z-30 py-3" onKeyDown={(event) => event.key === 'Escape' && close()}>
      <div className="container-page">
        <div className="card px-4 py-3 sm:px-5">
          <div className="flex items-center gap-3">
            <Link href="/" className="mr-auto flex min-h-11 items-center rounded-lg">
              <Logo className="w-32 sm:w-40" />
            </Link>
            <nav aria-label="Menu" className="hidden items-center gap-1 md:flex">
              {links}
            </nav>
            <LanguageToggle className="hidden md:inline-flex" />
            {user ? (
              <Link href={homeOf(user)} className={`${mainButton} whitespace-nowrap px-4 sm:px-5`}>
                <UserRound className="hidden h-4 w-4 sm:block" aria-hidden />
                My dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className={plainButton}>
                  {t('login')}
                </Link>
                <Link href="/register" className={`${mainButton} hidden sm:inline-flex`}>
                  {t('getStarted')}
                </Link>
              </>
            )}
            <button type="button" onClick={() => setIsOpen(!isOpen)} aria-label="Menu" aria-expanded={isOpen} aria-controls="pages" className="btn-round md:hidden">
              {isOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            </button>
          </div>
          {isOpen ? (
            <div id="pages" className="mt-3 animate-appear space-y-1 border-t border-soft-line pt-3 md:hidden">
              <nav aria-label="Menu">{links}</nav>
              <div className="flex gap-3 pt-2">
                <LanguageToggle className="flex-1" />
                {user ? null : (
                  <Link href="/register" onClick={close} className={`${mainButton} flex-1 sm:hidden`}>
                    {t('getStarted')}
                  </Link>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  )
}
