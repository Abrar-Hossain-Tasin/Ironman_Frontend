'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { OwnPasswordBar } from '@/components/account/own-password-bar'
import { LogoutButton } from '@/components/auth/logout-button'
import { WaitingBar } from '@/components/delivery/waiting-bar'
import { RequireAuth } from '@/components/auth/require-auth'
import { LanguageToggle } from '@/components/language-toggle'
import { Icon } from '@/components/ui/icon'
import { NotificationBell } from '@/components/ui/notification-bell'
import { useAuthStore } from '@/lib/auth-store'
import { menuOf } from '@/lib/menu'
import { cn, statusLabel } from '@/lib/utils'
import type { Right } from '@/types'

type PortalShellProps = {
  title: string
  subtitle: string
  /** What somebody needs to open this page. Nothing of it is loaded before. */
  right: Right
  children: ReactNode
}

/** The page itself, or the nearest one above it: a single order lights up "Orders", a new order only "New Order". */
function activeHref(hrefs: string[], pathname: string | null) {
  const above = hrefs.filter((href) => pathname === href || pathname?.startsWith(href + '/'))
  return above.sort((a, b) => b.length - a.length)[0]
}

export function PortalShell({ title, subtitle, right, children }: PortalShellProps) {
  const pathname = usePathname()
  const user = useAuthStore((state) => state.user)
  const nav = menuOf(user)
  const current = activeHref(nav.map((item) => item.href), pathname)
  return (
    <div className="min-h-screen bg-ironman-navy-50">
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-ironman-navy text-white lg:block">
        <div className="flex h-16 items-center border-b border-white/10 px-6 text-xl font-bold">IRONMAN</div>
        <nav className="space-y-1 px-3 py-5">
          {nav.map((item) => {
            const active = item.href === current
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white',
                  active && 'bg-white/10 text-white'
                )}
              >
                <Icon name={item.icon} className="h-4 w-4" aria-hidden />
                {item.label}
              </Link>
            )
          })}
        </nav>
      </aside>
      <div className="lg:pl-64">
        <header className="border-b border-ironman-navy-100 bg-white">
          <div className="container-page flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 sm:min-h-16 sm:gap-3 sm:py-4">
            <div>
              <p className="hidden text-xs font-medium uppercase tracking-wide text-ironman-red sm:block">{subtitle}</p>
              <h1 className="text-xl font-bold text-ironman-navy sm:text-2xl">{title}</h1>
            </div>
            <div className="flex items-center gap-3">
              {user ? (
                <p className="text-right text-sm font-semibold text-ironman-navy">
                  {user.fullName}
                  <span className="block text-xs font-normal text-gray-500">{statusLabel(user.role)}</span>
                </p>
              ) : null}
              <LanguageToggle compact />
              <NotificationBell />
              <LogoutButton />
            </div>
          </div>
          <nav className="container-page flex gap-2 overflow-x-auto pb-3 lg:hidden" aria-label="Menu">
            {nav.map((item) => {
              const active = item.href === current
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'tap-target inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-ironman-navy',
                    active ? 'bg-ironman-navy text-white' : 'bg-ironman-navy-50'
                  )}
                >
                  <Icon name={item.icon} className="h-4 w-4" aria-hidden />
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </header>
        <OwnPasswordBar />
        {user?.rights?.includes('DELIVER') ? <WaitingBar userId={user.id} /> : null}
        <main className="container-page py-6">
          <RequireAuth right={right}>{children}</RequireAuth>
        </main>
      </div>
    </div>
  )
}
