'use client'

import Link from 'next/link'
import { useRef, useState, type KeyboardEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { useLocale } from 'next-intl'
import { BackAfter, DeliveryPrice } from '@/components/orders/delivery-price'
import { ClothIcon, WorkIcon } from '@/components/ui/cloth-icon'
import { mainButton } from '@/components/ui/form'
import { nameIn, pricesOf, shortPrices, type LandingData } from '@/lib/landing'
import { inLanguage } from '@/lib/shop'
import { cn, formatBdt } from '@/lib/utils'

/** So many prices of a service. All of them stand on the page "Prices". */
const MOST_PRICES = 8

/** The line of the services on the card, dark blue with a red block, and what each one costs. All of them lie on each other, so the page below stays where it is when another one is chosen. */
export function ServiceTabs({ data, className }: { data: LandingData; className?: string }) {
  const language = useLocale()
  const [chosen, setChosen] = useState(0)
  const tabs = useRef<HTMLDivElement>(null)
  const all = pricesOf(data)
  const services = data.categories.flatMap((service) => {
    const prices = all.filter(({ work }) => work.id === service.id)
    return prices.length ? [{ service, prices }] : []
  })
  if (!services.length) return null

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = (chosen + step + services.length) % services.length
    setChosen(next)
    tabs.current?.querySelectorAll('button')[next]?.focus()
  }

  return (
    <div className={cn('card overflow-hidden shadow-lift', className)}>
      <div ref={tabs} role="tablist" aria-label="Our services" onKeyDown={onKeyDown} className="navy flex flex-wrap">
        {services.map(({ service }, index) => (
          <button
            key={service.id}
            type="button"
            role="tab"
            id={`service-${service.id}`}
            aria-controls={`prices-${service.id}`}
            aria-selected={index === chosen}
            tabIndex={index === chosen ? 0 : -1}
            onClick={() => setChosen(index)}
            className={cn(
              'flex flex-1 flex-col items-center gap-2 px-1 py-4 text-center text-xs min-[360px]:px-1.5 font-bold leading-tight transition-colors -outline-offset-4 sm:flex-row sm:justify-center sm:gap-3 sm:px-4 sm:py-5 sm:text-base',
              index === chosen ? 'bg-ironman-red' : 'hover:bg-white/10'
            )}
          >
            <WorkIcon name={service.name} icon={service.icon} className="h-6 w-6 flex-none" />
            <span translate="no">{nameIn(service, language).replaceAll('+', '+\u200b')}</span>
          </button>
        ))}
      </div>
      <div className="grid">
        {services.map(({ service, prices }, index) => (
          <div
            key={service.id}
            role="tabpanel"
            id={`prices-${service.id}`}
            aria-labelledby={`service-${service.id}`}
            className={cn('grid content-start gap-8 p-5 transition-opacity duration-300 [grid-area:1/1] sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:gap-14 lg:p-10', index !== chosen && 'invisible opacity-0')}
          >
            <div className="flex flex-col items-start">
              <h3 className="text-2xl font-bold sm:text-3xl" translate="no">
                {nameIn(service, language)}
              </h3>
              <p className="mt-2 text-lg text-muted" translate="no">
                {inLanguage(language, service.description, service.descriptionBn)}
              </p>
              <p className="mt-5 text-2xl font-bold text-ironman-red-dark">From {formatBdt(Math.min(...prices.map(({ price }) => price)))}</p>
              <BackAfter services={[service]} className="mt-1 font-bold" />
              <DeliveryPrice numbers={data.numbers} className="mt-1 text-sm text-muted" />
              <Link href="/customer/orders/new" className={`${mainButton} mt-6 min-h-12 px-6 text-base lg:mt-auto`}>
                Book a pickup
                <ArrowRight className="h-5 w-5" aria-hidden />
              </Link>
            </div>
            <div>
              <ul className="grid sm:grid-cols-2 sm:gap-x-10">
                {shortPrices(prices, MOST_PRICES).map(({ cloth, price }) => (
                  <li key={cloth.id} className="flex items-center gap-3 border-b border-line py-3">
                    <ClothIcon name={cloth.name} className="h-6 w-6 flex-none text-ironman-red" />
                    <span className="min-w-0 flex-1" translate="no">
                      {nameIn(cloth, language)}
                    </span>
                    <strong>{formatBdt(price)}</strong>
                  </li>
                ))}
              </ul>
              <Link href="/pricing" className="btn-text mt-3">
                View all prices
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
