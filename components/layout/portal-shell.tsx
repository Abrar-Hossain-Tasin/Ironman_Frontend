'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ChevronDown, Menu, X } from 'lucide-react'
import { OfficeOnWebsite } from '@/components/account/office-on-website'
import { OwnPasswordBar } from '@/components/account/own-password-bar'
import { LogoutButton } from '@/components/auth/logout-button'
import { RequireAuth } from '@/components/auth/require-auth'
import { Follow } from '@/components/delivery/follow'
import { WaitingBar } from '@/components/delivery/waiting-bar'
import { LanguageToggle } from '@/components/language-toggle'
import { Logo } from '@/components/layout/logo'
import { ShopHelp } from '@/components/layout/shop-help'
import { Icon } from '@/components/ui/icon'
import { Modal } from '@/components/ui/modal'
import { NotificationBell } from '@/components/ui/notification-bell'
import { RoleNames } from '@/components/ui/role-names'
import { SkipLink } from '@/components/ui/skip-link'
import { useAuthStore } from '@/lib/auth-store'
import { does, fitsInDock, menuOf, type MenuItem } from '@/lib/menu'
import { usePageTitle } from '@/lib/page-title'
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

/** The page of this tab before the one that is open. */
let before: string | null = null
let here: string | null = null

/** With big letters the menu at the bottom of the phone is higher. What stands above it has to know how high. */
function measureMenu(menu: HTMLElement | null) {
  if (!menu) return
  const root = document.documentElement
  const watcher = new ResizeObserver(() => root.style.setProperty('--menu', `${menu.offsetHeight}px`))
  watcher.observe(menu)
  return () => {
    watcher.disconnect()
    root.style.removeProperty('--menu')
  }
}

/** What stands around every page of somebody who is signed in: the menu, the title and the bell. */
export function PortalShell({ title, right, back, ownBar = false, children }: PortalShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  useEffect(() => {
    if (pathname === here) return
    ;[before, here] = [here, pathname]
    // The button that led here is gone. Without this the keyboard and a reading voice begin at the very top of the page
    if (before && document.activeElement === document.body) document.querySelector<HTMLElement>('h1[tabindex]')?.focus({ preventScroll: true })
  }, [pathname])
  const user = useAuthStore((state) => state.user)
  const [isOpen, setIsOpen] = useState(false)
  const menu = menuOf(user)
  const active = activeHref(menu.map((item) => item.href), pathname)
  const inDock = fitsInDock(menu)
  usePageTitle(title)
  const hasDock = inDock && menu.length > 0 && !ownBar

  return (
    <div className="min-h-dvh bg-page lg:pl-72" data-portal>
      <SkipLink />
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-line bg-surface lg:block">
        <div className="flex h-full flex-col">
          <Link href={menu[0]?.href ?? '/'} className="flex h-20 flex-none [@media(max-height:900px)]:h-14 items-center border-b border-line px-6 -outline-offset-4">
            <Logo />
          </Link>
          <MenuList menu={menu} active={active} className="menu-scroll min-h-0 flex-1 py-4 [@media(max-height:800px)]:py-1" />
          {user ? (
            <div className="border-t border-line p-4 [@media(max-height:900px)]:py-2">
              <p className="truncate font-bold">{user.fullName}</p>
              <p className="line-clamp-2 text-sm text-muted [@media(max-height:900px)]:line-clamp-1 [@media(max-height:800px)]:hidden">
                <RoleNames person={user} />
              </p>
              <div className="mt-3 flex gap-3 [@media(max-height:900px)]:mt-2">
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
            <Link href={back} onClick={(event) => {
              // Back in the browser, so that the list still has what somebody searched for
              if (before !== back || ownBar) return
              event.preventDefault()
              router.back()
            }} aria-label={ownBar ? 'Close' : 'Back'} className="btn-round">
              {/* The bar below goes back step by step, this one leaves */}
              {ownBar ? <X className="h-5 w-5" aria-hidden /> : <ArrowLeft className="h-5 w-5" aria-hidden />}
            </Link>
          ) : null}
          <div className="min-w-0 flex-1">
            <h1 tabIndex={-1} className="outline-none text-[clamp(1.125rem,7vw,1.5rem)] font-bold leading-tight sm:text-2xl">{title}</h1>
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

      <main className={cn('container-page outline-none pb-10 pt-5 lg:pt-8', hasDock && 'pb-28 lg:pb-10')}>
        <OwnPasswordBar />
        {user && does(user, 'DELIVER') ? <WaitingBar userId={user.id} /> : null}
        {user && user.role !== 'owner' && does(user, 'DELIVER') ? <Follow userId={user.id} /> : null}
        {/* On the first page and with the account. An owner opens the app every day and knows it, so only with the account */}
        {active && (active === '/account' || (active === menu[0]?.href && user?.role !== 'owner')) ? <OfficeOnWebsite /> : null}
        <RequireAuth right={right}>{children}</RequireAuth>
        {user?.rights?.includes('BOOK') ? <ShopHelp /> : null}
      </main>

      {hasDock ? (
        <nav ref={measureMenu} aria-label="Menu" className="fixed inset-x-0 bottom-0 z-40 flex bg-surface pb-[env(safe-area-inset-bottom)] shadow-dock lg:hidden">
          {menu.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.href === active ? 'page' : undefined}
              className={cn('flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 -outline-offset-4 text-center text-[min(0.8125rem,4.6vw)] font-bold leading-tight text-muted', item.href === active && 'text-ironman-red-dark shadow-here-top')}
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

/** So many entries fit on a laptop. A longer menu shows only the part that is used, the others open with a tap. */
const MOST_ENTRIES = 14

type MenuListProps = { menu: MenuItem[]; active?: string; onChosen?: () => void; className?: string }

function MenuList({ menu, active, onChosen, className }: MenuListProps) {
  const sections = [...new Set(menu.map((item) => item.section))]
  const list = useRef<HTMLElement>(null)
  const folds = menu.length > MOST_ENTRIES
  const here = menu.find((item) => item.href === active)?.section
  /** What was opened or closed by hand, until another page is opened. */
  const [byHand, setByHand] = useState<{ at?: string; open: Record<string, boolean> }>({ open: {} })
  const chosen = byHand.at === active ? byHand.open : {}
  const isShown = (section?: string) => !folds || !section || (chosen[section] ?? (section === here || section === sections.find(Boolean)))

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
        <div key={section ?? ''} className="mb-3 lg:[@media(max-height:900px)]:mb-1 lg:[@media(max-height:800px)]:border-t lg:[@media(max-height:800px)]:border-line lg:[@media(max-height:800px)]:pt-1 lg:[@media(max-height:800px)]:first:border-0">
          {section && folds ? (
            <button
              type="button"
              aria-expanded={isShown(section)}
              onClick={() => setByHand({ at: active, open: { ...chosen, [section]: !isShown(section) } })}
              className="flex min-h-11 w-full items-center justify-between gap-3 px-6 py-1 text-left text-sm font-bold text-muted -outline-offset-4 hover:bg-page hover:text-ironman-red-dark lg:[@media(max-height:900px)]:min-h-9"
            >
              {section}
              <ChevronDown className={cn('h-4 w-4 flex-none transition', isShown(section) && 'rotate-180')} aria-hidden />
            </button>
          ) : section ? (
            <p className="px-6 pb-1 pt-2 text-xs font-bold text-muted lg:[@media(max-height:900px)]:pt-1 lg:[@media(max-height:800px)]:sr-only">{section}</p>
          ) : null}
          {menu
            .filter((item) => item.section === section && isShown(section))
            .map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={onChosen}
                aria-current={item.href === active ? 'page' : undefined}
                className={cn('flex min-h-11 items-center gap-3 px-6 py-2 text-sm font-bold -outline-offset-4 hover:bg-page hover:text-ironman-red-dark lg:[@media(max-height:900px)]:min-h-7 lg:[@media(max-height:900px)]:py-0.5', item.href === active && 'bg-ironman-tint text-ironman-red-dark shadow-here')}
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
