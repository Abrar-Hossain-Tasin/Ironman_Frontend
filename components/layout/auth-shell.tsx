'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { LanguageToggle } from '@/components/language-toggle'
import { Logo } from '@/components/layout/logo'
import { OwnText } from '@/components/own-text'
import { HeroDrawing, Steam } from '@/components/public/drawings'
import { usePromises } from '@/components/public/promises'
import { usePageTitle } from '@/lib/page-title'

type AuthShellProps = {
  title: string
  text?: ReactNode
  children: ReactNode
  /** The way to the other page, below the box. */
  below?: ReactNode
}

/** Around everything that has to do with signing in. */
export function AuthShell({ title, text, children, below }: AuthShellProps) {
  usePageTitle(title)
  const promises = usePromises()
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      {/* Beside the form on a big screen: whose page this is, and what the shop promises */}
      <aside className="navy relative hidden overflow-hidden lg:block">
        <Steam />
        <div className="sticky top-0 flex h-dvh max-h-[60rem] flex-col justify-between gap-8 overflow-hidden p-12 pb-32 xl:p-16 xl:pb-32">
          <HeroDrawing drawing="iron" onDark className="w-3/5 max-w-72" />
          <ul className="space-y-5">
            {promises.map(({ title, text: more, icon: Icon }) => (
              <li key={title} className="flex max-w-md items-start gap-4">
                <span className="grid h-11 w-11 flex-none place-items-center rounded-lg bg-ironman-red">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-lg font-bold">
                    <OwnText of={title} />
                  </p>
                  <p>
                    <OwnText of={more} />
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="flex min-h-dvh flex-col px-[min(1.25rem,5vw)] py-4 sm:px-10 sm:py-6">
        <header className="flex items-center justify-between gap-3">
          <Link href="/" className="flex min-h-11 items-center rounded-lg">
            <Logo />
          </Link>
          <LanguageToggle />
        </header>
        <main className="mx-auto grid w-full max-w-md flex-1 content-center py-8">
          <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
          {text ? <p className="mt-2 text-muted">{text}</p> : null}
          {children}
          {below ? <p className="mt-8 border-t border-line pt-6 text-center text-muted">{below}</p> : null}
        </main>
      </div>
    </div>
  )
}
