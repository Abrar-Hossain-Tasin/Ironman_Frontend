'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { MapPin } from 'lucide-react'
import { useLocale } from 'next-intl'
import { HomeScreenHint } from '@/components/home-screen-hint'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteHeader } from '@/components/layout/site-header'
import { AreaLine, ShopPhone } from '@/components/layout/shop-facts'
import { HeroDrawing, Steam } from '@/components/public/drawings'
import { BookOrTrack, Hero, HeroWords, NextPickup } from '@/components/public/hero'
import { AppCard } from '@/components/public/get-app'
import { Banners, News } from '@/components/public/news'
import { usePromises } from '@/components/public/promises'
import { ServiceTabs } from '@/components/public/service-tabs'
import { OwnText, useIsShown } from '@/components/own-text'
import { mainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import type { SiteTextKey } from '@/lib/site-texts'
import { firstSlide, loadLanding, nameIn, townsOf, type LandingData } from '@/lib/landing'
import { cn } from '@/lib/utils'

const steps = [1, 2, 3, 4] as const

/** @param given null: the server of the website got no answer in time, so the browser asks again */
export function LandingPage({ given }: { given: LandingData | null }) {
  const [loaded, setLoaded] = useState<LandingData | null>(null)
  const data = given ?? loaded
  const slides = data?.slides.length ? data.slides : [firstSlide]
  const news = data?.announcements ?? []

  useEffect(() => {
    // The page can be read without an answer too: with its first slide, but without prices
    if (!given) loadLanding(apiFetch).then(setLoaded, () => {})
  }, [given])

  return (
    <>
      <News news={news} opens wide />
      <SiteHeader />
      <main id="content">
        {data && !data.heroShown ? (
          <>
            <Banners news={news} className="py-8" />
            <ServicesFirst data={data} />
            <Promises className="pt-12 sm:pt-16" />
          </>
        ) : (
          <>
            <Hero key={slides.map((slide) => slide.id).join()} slides={slides} data={data} />
            <Promises className="relative z-10 -mt-10 lg:-mt-14" />
            <Banners news={news} className="pt-12" />
            {data ? <Services data={data} /> : null}
          </>
        )}
        <Steps />
        <BookNow areas={data?.areas ?? []} isFree={data?.numbers.deliveryCharge === 0} />
        <AppCard className="container-page pb-12" />
        <HomeScreenHint className="container-page pb-12" />
      </main>
      <SiteFooter />
    </>
  )
}

/** The page without its hero: the headline is short, and the services with their prices are the first thing. */
function ServicesFirst({ data }: { data: LandingData }) {
  return (
    <>
      <section className="navy relative overflow-hidden">
        <Steam />
        <div className="container-page relative grid pb-36 pt-10 sm:pb-40 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-center lg:gap-10">
          <div>
            <NextPickup data={data} />
            <HeroWords slide={firstSlide} isHeadline size="medium" />
            <AreaLine given={data.areas} className="mt-5" />
            <BookOrTrack className="mt-6" />
          </div>
          <HeroDrawing drawing="iron" onDark className="hidden w-72 justify-self-end lg:block" />
        </div>
      </section>
      <section className="container-page relative -mt-24" aria-labelledby="services">
        <h2 id="services" className="sr-only">
          <OwnText of="services.title" />
        </h2>
        <ServiceTabs data={data} />
      </section>
    </>
  )
}

function Heading({ title, text }: { title: SiteTextKey; text: SiteTextKey }) {
  return (
    <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-12">
      <h2 className="text-3xl font-bold sm:text-4xl">
        <OwnText of={title} />
      </h2>
      <p className="mt-2 text-lg text-muted">
        <OwnText of={text} />
      </p>
    </div>
  )
}

/** The owner can hide a promise or a step. The others then share the whole width. */
const columns = ['', '', 'lg:grid-cols-2', 'lg:grid-cols-3', 'lg:grid-cols-4']

export function Promises({ className }: { className?: string }) {
  const shown = usePromises()
  if (!shown.length) return null
  return (
    <div className={cn('container-page', className)}>
      <ul className={cn('card grid gap-x-8 gap-y-5 p-5 shadow-lift sm:p-7 lg:gap-x-0 lg:divide-x lg:divide-line lg:px-2', shown.length > 1 && 'sm:grid-cols-2', columns[shown.length])}>
        {shown.map(({ title, text, icon: Icon }) => (
          <li key={title} className="flex items-start gap-4 lg:px-5">
            <span className="tile">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h2 className="font-bold">
                <OwnText of={title} />
              </h2>
              <p className="text-sm text-muted">
                <OwnText of={text} />
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Services({ data }: { data: LandingData }) {
  return (
    <section className="container-page pt-16 sm:pt-24">
      <Heading title="services.title" text="services.text" />
      <ServiceTabs data={data} />
    </section>
  )
}

function Steps() {
  const isShown = useIsShown()
  const shown = steps.filter((step) => isShown(`steps.${step}`))
  if (!isShown('steps') || !shown.length) return null
  return (
    <section className="mt-16 border-y border-line bg-page py-14 sm:mt-24 sm:py-20">
      <div className="container-page">
        <Heading title="steps.title" text="steps.text" />
        <ol className={cn('grid gap-4 sm:gap-6', shown.length > 1 && 'sm:grid-cols-2', columns[shown.length])}>
          {shown.map((step, index) => (
            <li key={step} className="card reveal relative flex gap-4 p-5 sm:block sm:p-6">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-ironman-red text-xl font-bold text-white" aria-hidden>
                {index + 1}
              </span>
              {/* There is one more after this */}
              {index < shown.length - 1 ? <span className="absolute left-[5.25rem] right-6 top-12 hidden h-0.5 bg-line lg:block" aria-hidden /> : null}
              <div className="min-w-0 sm:mt-5">
                <h3 className="heading">
                  <OwnText of={`steps.${step}.title`} />
                </h3>
                <p className="mt-1 text-muted">
                  <OwnText of={`steps.${step}.text`} />
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/** The back of the card. @param isFree Pickup and return cost nothing at the moment */
function BookNow({ areas, isFree }: { areas: LandingData['areas']; isFree: boolean }) {
  const language = useLocale()
  return (
    <section className="container-page py-14 sm:py-20">
      <div className="navy relative overflow-hidden rounded-xl px-6 py-10 sm:px-12 sm:py-14">
        <Steam />
        <div className="relative flex flex-wrap items-center justify-between gap-x-12 gap-y-8">
          <div className="min-w-0 flex-1 basis-80">
            <h2 className="text-3xl font-bold sm:text-4xl">
              <OwnText of="end.title" />
            </h2>
            {isFree ? (
              <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xl font-bold sm:text-2xl">
                <span className="mark">Free</span>
                <span>Pickup and return</span>
              </p>
            ) : null}
            {areas.length ? (
              <div className="mt-5 flex items-start gap-3">
                <MapPin className="mt-0.5 h-6 w-6 flex-none" aria-hidden />
                <div>
                  <h3 className="font-bold">Areas we serve</h3>
                  {townsOf(areas.map((area) => nameIn(area, language))).map((town) => (
                    <p key={town} translate="no">
                      {town}
                    </p>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
          <div className="grid w-full gap-4 sm:w-auto">
            <Link href="/customer/orders/new" className={`${mainButton} min-h-14 px-8 text-base`}>
              Book a pickup
            </Link>
            <ShopPhone className="justify-center text-xl sm:text-2xl" />
          </div>
        </div>
      </div>
    </section>
  )
}
