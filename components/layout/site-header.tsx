'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowLeft, Menu, UserRound, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { LanguageToggle } from '@/components/language-toggle'
import { Logo } from '@/components/layout/logo'
import { mainButton, plainButton } from '@/components/ui/form'
import { SkipLink } from '@/components/ui/skip-link'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'
import { isApp } from '@/lib/phone'
import { cn } from '@/lib/utils'

/** The bar of the pages that everybody can see. @param asVisitor The landing page as somebody without an account sees it, for the preview of the office */
export function SiteHeader({ asVisitor = false }: { asVisitor?: boolean }) {
  const t = useTranslations('common')
  // In the app every address ends with a slash
  const here = usePathname()?.replace(/(?<=.)\/$/, '')
  const inApp = isApp && !asVisitor
  const pathname = asVisitor ? '/' : here
  const signedIn = useAuthStore((state) => state.user)
  const user = asVisitor ? null : signedIn
  const router = useRouter()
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
      className={cn('flex min-h-11 items-center px-4 font-bold hover:text-ironman-red-dark lg:min-h-[4.75rem]', pathname === page.href && 'text-ironman-red-dark shadow-here lg:shadow-here-bottom')}
    >
      {page.label}
    </Link>
  ))

  return (
    <header className="sticky top-[env(safe-area-inset-top)] z-30 border-b border-line bg-surface" onKeyDown={(event) => event.key === 'Escape' && close()}>
      <SkipLink />
      <div className="container-page">
        <div className="flex min-h-16 items-center gap-3 lg:min-h-[4.75rem]">
          {inApp ? (
            <button type="button" onClick={() => router.back()} aria-label="Back" className="btn-round">
              <ArrowLeft className="h-5 w-5" aria-hidden />
            </button>
          ) : null}
          <Link href="/" className="mr-auto flex min-h-11 min-w-0 items-center rounded-lg lg:mr-8">
            <Logo className="w-[min(8rem,34vw)] sm:w-40" />
          </Link>
          <nav aria-label="Menu" className="mr-auto hidden items-center lg:flex">
            {links}
          </nav>
          <LanguageToggle className="hidden border-transparent lg:inline-flex" />
          {user ? (
            <Link href={homeOf(user)} className={`${mainButton} min-w-0 px-[min(1rem,3vw)] leading-tight sm:px-5`}>
              <UserRound className="hidden h-4 w-4 sm:block" aria-hidden />
              My dashboard
            </Link>
          ) : inApp ? null : (
            <>
              <Link href="/login" className={`${plainButton} min-w-0 px-[min(0.75rem,3vw)] leading-tight sm:px-5`}>
                {t('login')}
              </Link>
              <Link href="/register" className={`${mainButton} hidden sm:inline-flex`}>
                {t('getStarted')}
              </Link>
            </>
          )}
          {/* In the app the way goes back, and its own menu has everything */}
          {inApp ? null : (
            <button type="button" onClick={() => setIsOpen(!isOpen)} aria-label="Menu" aria-expanded={isOpen} aria-controls="pages" className="btn-round flex-none lg:hidden">
              {isOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            </button>
          )}
        </div>
        {isOpen ? (
          <div id="pages" className="animate-appear space-y-1 border-t border-line py-3 lg:hidden">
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
    </header>
  )
}
