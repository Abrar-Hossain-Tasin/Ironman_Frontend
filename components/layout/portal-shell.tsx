'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Menu, X } from 'lucide-react'
import { OwnPasswordBar } from '@/components/account/own-password-bar'
import { LogoutButton } from '@/components/auth/logout-button'
import { RequireAuth } from '@/components/auth/require-auth'
import { WaitingBar } from '@/components/delivery/waiting-bar'
import { LanguageToggle } from '@/components/language-toggle'
import { Logo } from '@/components/layout/logo'
import { ShopHelp } from '@/components/layout/shop-help'
import { Icon } from '@/components/ui/icon'
import { Modal } from '@/components/ui/modal'
import { NotificationBell } from '@/components/ui/notification-bell'
import { RoleNames } from '@/components/ui/role-names'
import { useAuthStore } from '@/lib/auth-store'
import { does, fitsInDock, menuOf, type MenuItem } from '@/lib/menu'
import { cn } from '@/lib/utils'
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
    <div className="min-h-dvh bg-page lg:pl-72" data-portal>
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-line bg-surface lg:block">
        <div className="flex h-full flex-col">
          <Link href={menu[0]?.href ?? '/'} className="flex h-20 flex-none items-center border-b border-line px-6 -outline-offset-4">
            <Logo />
          </Link>
          <MenuList menu={menu} active={active} className="menu-scroll min-h-0 flex-1 py-4" />
          {user ? (
            <div className="border-t border-line p-4">
              <p className="truncate font-bold">{user.fullName}</p>
              <p className="line-clamp-2 text-sm text-muted">
                <RoleNames person={user} />
              </p>
              <div className="mt-3 flex gap-3">
                <LanguageToggle className="flex-1 px-2" />
                <LogoutButton className="flex-1 px-2" />
              </div>
            </div>
          ) : null}
        </div>
      </aside>

      <header className="navy">
        <div className="container-page flex min-h-[4.5rem] items-center gap-[min(0.75rem,12px)] py-3 lg:h-20">
          {back ? (
            <Link href={back} aria-label={ownBar ? 'Close' : 'Back'} className="btn-round">
              {/* The bar below goes back step by step, this one leaves */}
              {ownBar ? <X className="h-5 w-5" aria-hidden /> : <ArrowLeft className="h-5 w-5" aria-hidden />}
            </Link>
          ) : null}
          <div className="min-w-0 flex-1">
            <h1 className="text-[clamp(1.125rem,7vw,1.5rem)] font-bold leading-tight sm:text-2xl">{title}</h1>
            {user ? (
              <p className="truncate text-sm text-white/80 lg:hidden">
                {user.fullName}, <RoleNames person={user} />
              </p>
            ) : null}
          </div>
          <NotificationBell />
          {inDock ? null : (
            <button type="button" onClick={() => setIsOpen(true)} aria-label="Menu" aria-haspopup="dialog" className="btn-round lg:hidden">
              <Menu className="h-5 w-5" aria-hidden />
            </button>
          )}
        </div>
      </header>

      <main className={cn('container-page pb-10 pt-5 lg:pt-8', hasDock && 'pb-28 lg:pb-10')}>
        <OwnPasswordBar />
        {user && does(user, 'DELIVER') ? <WaitingBar userId={user.id} /> : null}
        <RequireAuth right={right}>{children}</RequireAuth>
        {user?.rights?.includes('BOOK') ? <ShopHelp /> : null}
      </main>

      {hasDock ? (
        <nav aria-label="Menu" className="fixed inset-x-0 bottom-0 z-40 flex bg-surface pb-[env(safe-area-inset-bottom)] shadow-dock lg:hidden">
          {menu.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.href === active ? 'page' : undefined}
              className={cn('flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 -outline-offset-4 text-center text-[min(0.75rem,3.75vw)] font-bold leading-tight text-muted', item.href === active && 'text-ironman-red-dark shadow-here-top')}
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
  const list = useRef<HTMLElement>(null)

  // On a low screen the entry of this page can be further down
  useEffect(() => {
    const entry = list.current?.querySelector('[aria-current]')
    if (!list.current || !entry) return
    const [box, place] = [list.current.getBoundingClientRect(), entry.getBoundingClientRect()]
    if (place.bottom > box.bottom - 40 || place.top < box.top) list.current.scrollTop += place.top - box.top - box.height / 2
  }, [active])

  return (
    <nav ref={list} aria-label="Menu" className={className}>
      {sections.map((section) => (
        <div key={section ?? ''} className="mb-3">
          {section ? <p className="px-6 pb-1 pt-2 text-xs font-bold text-muted">{section}</p> : null}
          {menu
            .filter((item) => item.section === section)
            .map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={onChosen}
                aria-current={item.href === active ? 'page' : undefined}
                className={cn('flex min-h-11 items-center gap-3 px-6 py-2 text-sm font-bold -outline-offset-4 hover:bg-page hover:text-ironman-red-dark lg:[@media(max-height:900px)]:min-h-9 lg:[@media(max-height:900px)]:py-1', item.href === active && 'bg-ironman-tint text-ironman-red-dark shadow-here')}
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
