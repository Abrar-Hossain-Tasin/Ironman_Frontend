import Link from 'next/link'
import type { ReactNode } from 'react'
import { LanguageToggle } from '@/components/language-toggle'
import { Logo } from '@/components/layout/logo'
import { Balls, HeroDrawing } from '@/components/public/drawings'

type AuthShellProps = {
  title: string
  text?: ReactNode
  children: ReactNode
  /** The way to the other page, below the box. */
  below?: ReactNode
}

/** Around everything that has to do with signing in. */
export function AuthShell({ title, text, children, below }: AuthShellProps) {
  return (
    <div className="container-page flex min-h-dvh flex-col py-5">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" className="flex min-h-11 items-center rounded-lg">
          <Logo />
        </Link>
        <LanguageToggle />
      </header>
      <main className="mx-auto grid w-full max-w-md flex-1 content-center gap-10 py-8 lg:max-w-5xl lg:grid-cols-2 lg:items-center lg:gap-16">
        <div className="relative hidden aspect-[4/3] place-items-center lg:grid" aria-hidden>
          <Balls />
          <HeroDrawing drawing="iron" className="w-4/5 animate-float" />
        </div>
        <div>
          <section className="card p-6 sm:p-8">
            <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
            {text ? <p className="mt-2 text-muted">{text}</p> : null}
            {children}
          </section>
          {below ? <p className="mt-6 text-center text-muted">{below}</p> : null}
        </div>
      </main>
    </div>
  )
}
