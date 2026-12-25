'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { ArrowLeft, Menu, X } from 'lucide-react'
import { OwnPasswordBar } from '@/components/account/own-password-bar'
import { LogoutButton } from '@/components/auth/logout-button'
import { RequireAuth } from '@/components/auth/require-auth'
import { WaitingBar } from '@/components/delivery/waiting-bar'
import { LanguageToggle } from '@/components/language-toggle'
import { Logo } from '@/components/layout/logo'
import { Icon } from '@/components/ui/icon'
import { Modal } from '@/components/ui/modal'
import { NotificationBell } from '@/components/ui/notification-bell'
import { useAuthStore } from '@/lib/auth-store'
import { fitsInDock, menuOf, type MenuItem } from '@/lib/menu'
import { cn, statusLabel } from '@/lib/utils'
import type { Right } from '@/types'

type PortalShellProps = {
  title: string
  /** What somebody needs to open this page. Nothing of it is loaded before. Left out for pages of everybody who is signed in. */
  right?: Right
  /** The page above this one. */
  back?: string
  /** A page with a bar of its own at the bottom of the phone. */
  ownBar?: boolean
  children: ReactNode
}

/** The page itself, or the nearest one above it: a single order lights up "Orders", a new order only "New order". */
function activeHref(hrefs: string[], pathname: string | null) {
  const above = hrefs.filter((href) => pathname === href || pathname?.startsWith(href + '/'))
  return above.sort((a, b) => b.length - a.length)[0]
}

/** What stands around every page of somebody who is signed in: the menu, the title and the bell. */
export function PortalShell({ title, right, back, ownBar = false, children }: PortalShellProps) {
  const pathname = usePathname()
  const user = useAuthStore((state) => state.user)
  const [isOpen, setIsOpen] = useState(false)
  const menu = menuOf(user)
  const active = activeHref(menu.map((item) => item.href), pathname)
  const inDock = fitsInDock(menu)
  const hasDock = inDock && menu.length > 0 && !ownBar

  return (
    <div className="lg:pl-72" data-portal>
      <aside className="fixed inset-y-0 left-0 hidden w-72 p-4 lg:block">
        <div className="card flex h-full flex-col">
          <Link href={menu[0]?.href ?? '/'} className="mx-5 mb-2 mt-5 flex min-h-11 items-center rounded-lg">
            <Logo />
          </Link>
          <MenuList menu={menu} active={active} className="flex-1 overflow-y-auto overscroll-contain px-3 py-2" />
          {user ? (
            <div className="border-t border-soft-line p-4">
              <p className="truncate font-bold">{user.fullName}</p>
              <p className="text-sm text-muted">{statusLabel(user.role)}</p>
              <div className="mt-3 flex gap-3">
                <LanguageToggle className="flex-1 px-2" />
                <LogoutButton className="flex-1 px-2" />
              </div>
            </div>
          ) : null}
        </div>
      </aside>

      <header className="container-page flex items-center gap-3 pt-5">
        {back ? (
          <Link href={back} aria-label={ownBar ? 'Close' : 'Back'} className="btn-round">
            {/* The bar below goes back step by step, this one leaves */}
            {ownBar ? <X className="h-5 w-5" aria-hidden /> : <ArrowLeft className="h-5 w-5" aria-hidden />}
          </Link>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
          {user ? (
            <p className="truncate text-sm text-muted lg:hidden">
              {user.fullName}, {statusLabel(user.role)}
            </p>
          ) : null}
        </div>
        <NotificationBell />
        {inDock ? null : (
          <button type="button" onClick={() => setIsOpen(true)} aria-label="Menu" aria-haspopup="dialog" className="btn-round lg:hidden">
            <Menu className="h-5 w-5" aria-hidden />
          </button>
        )}
      </header>

      <main className={cn('container-page pb-10 pt-5', hasDock && 'pb-32 lg:pb-10')}>
        <OwnPasswordBar />
        {user?.rights?.includes('DELIVER') ? <WaitingBar userId={user.id} /> : null}
        <RequireAuth right={right}>{children}</RequireAuth>
      </main>

      {hasDock ? (
        <nav aria-label="Menu" className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 flex gap-1 rounded-3xl bg-soft p-2 shadow-dock lg:hidden">
          {menu.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.href === active ? 'page' : undefined}
              className={cn('flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-center text-xs font-bold leading-tight text-muted', item.href === active && 'text-ironman-red-dark shadow-in')}
            >
              <Icon name={item.icon} className="h-6 w-6 flex-none" aria-hidden />
              {item.label}
            </Link>
          ))}
        </nav>
      ) : null}

      {isOpen ? (
        <Modal title="Menu" onClose={() => setIsOpen(false)}>
          <MenuList menu={menu} active={active} onChosen={() => setIsOpen(false)} />
          <div className="mt-4 flex gap-3">
            <LanguageToggle className="flex-1" />
            <LogoutButton className="flex-1" />
          </div>
        </Modal>
      ) : null}
    </div>
  )
}

type MenuListProps = { menu: MenuItem[]; active?: string; onChosen?: () => void; className?: string }

function MenuList({ menu, active, onChosen, className }: MenuListProps) {
  const sections = [...new Set(menu.map((item) => item.section))]
  return (
    <nav aria-label="Menu" className={className}>
      {sections.map((section) => (
        <div key={section ?? ''} className="mb-3">
          {section ? <p className="px-3 pb-1 pt-2 text-xs font-bold text-muted">{section}</p> : null}
          {menu
            .filter((item) => item.section === section)
            .map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={onChosen}
                aria-current={item.href === active ? 'page' : undefined}
                className={cn('flex min-h-11 items-center gap-3 rounded-2xl px-3 py-2 text-sm font-bold hover:text-ironman-red-dark', item.href === active && 'text-ironman-red-dark shadow-in-sm')}
              >
                <Icon name={item.icon} className="h-5 w-5 flex-none" aria-hidden />
                {item.label}
              </Link>
            ))}
        </div>
      ))}
    </nav>
  )
}
