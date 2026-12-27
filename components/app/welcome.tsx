'use client'

import Link from 'next/link'
import { useLocale } from 'next-intl'
import { LanguageToggle } from '@/components/language-toggle'
import { Logo } from '@/components/layout/logo'
import { HeroDrawing, Steam } from '@/components/public/drawings'
import { mainButton, plainButton } from '@/components/ui/form'
import { firstSlide } from '@/lib/landing'

/** The first thing in the app for somebody who is not signed in. Everything on it lies on the phone, so it is there without internet too. */
export function Welcome() {
  const isBangla = useLocale() === 'bn'
  return (
    // The red reaches up behind the clock of the phone
    <div className="relative mt-[calc(-1*env(safe-area-inset-top))] flex min-h-dvh flex-col overflow-hidden bg-ironman-red text-white">
      <Steam />
      <header className="relative flex items-center justify-between gap-3 px-[min(1.25rem,5vw)] pt-[calc(1rem+env(safe-area-inset-top))] sm:px-10">
        <Logo onDark />
        <LanguageToggle className="border-white/60 bg-transparent text-white hover:border-white hover:text-white active:bg-white/20" />
      </header>
      <main className="relative flex flex-1 flex-col">
        <div className="mx-auto grid w-full max-w-md flex-1 animate-appear content-center justify-items-center gap-8 px-[min(1.5rem,5vw)] py-6 text-center [@media(max-height:40rem)]:gap-4 [@media(max-height:40rem)]:py-4">
          {/* On a low screen the buttons are more important than the drawing */}
          <HeroDrawing drawing="iron" onRed className="w-[min(60%,14rem)] [@media(max-height:26rem)]:hidden [@media(max-height:40rem)]:w-28" />
          <div>
            <h1 className="text-3xl font-bold [&:lang(en)]:text-2xl [@media(max-height:40rem)]:text-2xl" translate="no">
              {isBangla ? firstSlide.titleBn : firstSlide.title} <span className="block">{isBangla ? firstSlide.titleEndBn : firstSlide.titleEnd}</span>
            </h1>
            <p className="mt-3 text-lg">We collect, clean, press and return your clothes.</p>
          </div>
        </div>
        <div className="rounded-t-3xl bg-surface px-[min(1.25rem,5vw)] pb-[calc(1rem+env(safe-area-inset-bottom))] pt-6 [@media(max-height:40rem)]:pt-4">
          <div className="mx-auto grid max-w-md gap-3 [@media(max-height:26rem)]:max-w-2xl [@media(max-height:26rem)]:grid-cols-2">
            <Link href="/register" className={`${mainButton} min-h-14 text-base`}>
              Create an account
            </Link>
            <Link href="/login" className={`${plainButton} min-h-14 text-base`}>
              Sign in
            </Link>
            <Link href="/pricing" className="btn-text justify-self-center px-3 [@media(max-height:26rem)]:col-span-2">
              View prices
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
