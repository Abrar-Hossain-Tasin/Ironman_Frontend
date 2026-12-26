'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, ListChecks, MapPin, ShieldCheck, Tag, Truck } from 'lucide-react'
import { useLocale } from 'next-intl'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteHeader } from '@/components/layout/site-header'
import { Hero } from '@/components/public/hero'
import { News } from '@/components/public/news'
import { WorkIcon } from '@/components/ui/cloth-icon'
import { mainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { firstSlide, loadLanding, nameIn, townsOf, type LandingData } from '@/lib/landing'
import { formatBdt } from '@/lib/utils'

// Only what the shop really does. Figures and reviews come in here when there are real ones
const promises = [
  { title: 'Pickup and return', text: 'At your door, at a time that suits you', icon: Truck },
  { title: 'Verified count', text: 'Items are counted with you and confirmed by you', icon: ListChecks },
  { title: 'Transparent pricing', text: 'You see the full price before you book', icon: Tag },
  { title: 'Item protection', text: 'We compensate for loss or damage, up to the limit shown when you book', icon: ShieldCheck }
]

const steps = [
  { title: 'Book online', text: 'Select your items, the services you need and a convenient time.' },
  { title: 'We collect', text: 'Every item is tagged with its own number at our shop, so nothing gets mixed up.' },
  { title: 'We clean and press', text: 'If treating a stain carries any risk, we ask for your approval first.' },
  { title: 'We deliver', text: 'Pay in cash or by bKash when your clothes are returned.' }
]

/** @param given null: the server of the website got no answer in time, so the browser asks again */
export function LandingPage({ given }: { given: LandingData | null }) {
  const [loaded, setLoaded] = useState<LandingData | null>(null)
  const data = given ?? loaded
  const slides = data?.slides.length ? data.slides : [firstSlide]

  useEffect(() => {
    // The page can be read without an answer too: with its first slide, but without prices
    if (!given) loadLanding(apiFetch).then(setLoaded, () => {})
  }, [given])

  return (
    <>
      <News news={data?.announcements ?? []} opens className="container-page pt-3" />
      <SiteHeader />
      <main>
        <Hero key={slides.map((slide) => slide.id).join()} slides={slides} data={data} />
        <ul className="container-page grid grid-cols-2 gap-4 pt-10 sm:gap-5 lg:grid-cols-4">
          {promises.map(({ title, text, icon: Icon }) => (
            <li key={title} className="card flex flex-col gap-3 p-4 sm:p-5 xl:flex-row xl:items-center">
              <span className="tile">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h2 className="font-bold">{title}</h2>
                <p className="text-sm text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
        {data ? <Services data={data} /> : null}
        <Steps areas={data?.areas ?? []} />
      </main>
      <SiteFooter />
    </>
  )
}

function Services({ data }: { data: LandingData }) {
  const language = useLocale()
  const services = data.categories.flatMap((service) => {
    const prices = data.pricing.filter((cell) => cell.serviceCategoryId === service.id).map((cell) => cell.price)
    return prices.length ? [{ ...service, from: Math.min(...prices) }] : []
  })
  if (!services.length) return null
  return (
    <section className="container-page pt-16 sm:pt-20">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6">
        <h2 className="text-3xl font-bold">Our services</h2>
        <Link href="/pricing" className="btn-text text-base">
          View all prices
          <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>
      </div>
      {/* One list on a phone, a row of boxes on a big screen */}
      <ul className="card lines px-5 lg:flex lg:gap-5 lg:divide-y-0 lg:rounded-none lg:bg-transparent lg:px-0 lg:shadow-none">
        {services.map((service) => (
          <li key={service.id} className="lg:card reveal flex items-center gap-4 py-4 lg:flex-1 lg:flex-col lg:items-start lg:p-5">
            <span className="tile">
              <WorkIcon name={service.name} className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="heading" translate="no">
                {nameIn(service, language)}
              </h3>
              <p className="text-sm text-muted">{service.description}</p>
            </div>
            <p className="flex-none text-right font-bold">From {formatBdt(service.from)}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Steps({ areas }: { areas: LandingData['areas'] }) {
  const language = useLocale()
  return (
    <section className="container-page pt-16 sm:pt-20">
      <h2 className="mb-5 text-3xl font-bold">How it works</h2>
      <div className="card p-6 sm:p-8">
        <ol className="grid gap-8 lg:grid-cols-4 lg:gap-6">
          {steps.map((step, index) => (
            <li key={step.title} className="reveal relative flex gap-5 lg:block">
              {index < steps.length - 1 ? (
                <span className="absolute -bottom-6 left-[1.3125rem] top-14 w-1.5 rounded-full bg-soft-line shadow-rail lg:-right-4 lg:bottom-auto lg:left-14 lg:top-[1.3125rem] lg:h-1.5 lg:w-auto" aria-hidden />
              ) : null}
              <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-main text-xl font-bold text-white shadow-main" aria-hidden>
                {index + 1}
              </span>
              <div className="lg:mt-4">
                <h3 className="heading">{step.title}</h3>
                <p className="mt-1 text-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-10 gap-y-6 border-t border-soft-line pt-6">
          {areas.length ? (
            <div className="flex min-w-0 flex-1 basis-72 items-center gap-4">
              <span className="tile">
                <MapPin className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h3 className="font-bold">Areas we serve</h3>
                {townsOf(areas.map((area) => nameIn(area, language))).map((town) => (
                  <p key={town} className="text-muted" translate="no">
                    {town}
                  </p>
                ))}
              </div>
            </div>
          ) : null}
          <Link href="/customer/orders/new" className={`${mainButton} min-h-14 w-full px-7 text-base sm:w-auto`}>
            Book a pickup
          </Link>
        </div>
      </div>
    </section>
  )
}
