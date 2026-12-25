'use client'

import Link from 'next/link'
import { useRef, useState, type TouchEvent } from 'react'
import { ArrowRight, Pause, Play } from 'lucide-react'
import { useLocale } from 'next-intl'
import { OrderTrack } from '@/components/orders/order-track'
import { firstVisit } from '@/components/orders/visit-picker'
import { Balls, HeroDrawing } from '@/components/public/drawings'
import { ClothIcon } from '@/components/ui/cloth-icon'
import { mainButton, plainButton } from '@/components/ui/form'
import { Badge, StatusBadge } from '@/components/ui/status-badge'
import { dayText, hourText, today } from '@/lib/days'
import { nameIn, pictureUrl, written, type LandingData } from '@/lib/landing'
import { cn, formatBdt } from '@/lib/utils'
import type { HeroSlide } from '@/types'

/** So far has a finger to go, in pixels, before it means the next slide. */
const SWIPE = 45

/**
 * The top of the landing page. With more than one slide it moves: the red line below the picture grows, and at its end the next one comes.
 * So nothing moves for people who have told their device that they do not want that.
 * A finger to the side is only for the slides (touch-pan-y): some browsers would go back to the page before.
 */
export function Hero({ slides, data }: { slides: HeroSlide[]; data: LandingData | null }) {
  const [now, setNow] = useState(0)
  const [isStopped, setIsStopped] = useState(false)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const moves = slides.length > 1
  const go = (step: number) => setNow((now + step + slides.length) % slides.length)

  function onTouchEnd(event: TouchEvent) {
    if (!moves || !touch.current) return
    const { clientX, clientY } = event.changedTouches[0]
    const way = clientX - touch.current.x
    if (Math.abs(way) > SWIPE && Math.abs(way) > 2 * Math.abs(clientY - touch.current.y)) go(way < 0 ? 1 : -1)
    touch.current = null
  }

  return (
    <section
      className="group container-page grid touch-pan-y touch-pinch-zoom grid-cols-[minmax(0,1fr)] gap-10 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:pt-10"
      onTouchStart={(event) => (touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY })}
      onTouchEnd={onTouchEnd}
    >
      <div data-words>
        {/* All slides lie on each other, so the buttons below stay where they are. A short one has its empty space above */}
        <div className="grid items-end">
          {slides.map((slide, index) => (
            <div key={slide.id} className={cn('transition-all duration-700 [grid-area:1/1]', index !== now && 'invisible translate-y-3 opacity-0')}>
              <NextPickup data={data} />
              <HeroWords slide={slide} isHeadline={index === now} />
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3 sm:gap-4">
          <Link href="/customer/orders/new" className={`${mainButton} min-h-14 flex-1 whitespace-nowrap px-3 sm:flex-none sm:px-7 sm:text-base`}>
            Book a pickup
          </Link>
          <Link href="/track" className={`${plainButton} min-h-14 flex-1 whitespace-nowrap px-3 sm:flex-none sm:px-7 sm:text-base`}>
            Where is my order?
            <ArrowRight className="hidden h-5 w-5 sm:block" aria-hidden />
          </Link>
        </div>
      </div>

      <div>
        <div className="relative h-80 sm:h-96 lg:h-[27rem]">
          {slides.map((slide, index) => (
            <HeroPicture key={slide.id} slide={slide} isShown={index === now} />
          ))}
          <div className={cn('transition-all duration-700', slides[now].pictureId && 'invisible opacity-0')} aria-hidden>
            <PriceExample data={data} />
            <OrderExample />
          </div>
        </div>
        {moves ? (
          <div className="mt-5 flex items-center justify-center">
            <button type="button" onClick={() => setIsStopped(!isStopped)} aria-label={isStopped ? 'Let the pictures change' : 'Stop the pictures'} className="btn-round mr-3 motion-reduce:hidden">
              {isStopped ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />}
            </button>
            {slides.map((slide, index) => (
              <button key={slide.id} type="button" onClick={() => setNow(index)} aria-label={`Picture ${index + 1}`} aria-current={index === now} className="grid h-11 min-w-8 place-items-center rounded-lg px-1.5">
                <span className={cn('block h-2.5 overflow-hidden rounded-full bg-soft-line shadow-rail transition-[width] duration-300', index === now ? 'w-10' : 'w-2.5')}>
                  {index === now ? (
                    <span
                      onAnimationEnd={() => go(1)}
                      className={cn('block h-full origin-left rounded-full bg-ironman-red', !isStopped && 'animate-fill group-has-[[data-words]:hover]:[animation-play-state:paused]')}
                    />
                  ) : null}
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}

/** The slide that is shown is the headline of the page. The office sees the words like this too, smaller, while it writes them. */
export function HeroWords({ slide, isHeadline = false, small = false }: { slide: HeroSlide; isHeadline?: boolean; small?: boolean }) {
  const language = useLocale()
  const { title, text } = written(slide, language)
  const end = language !== 'bn' && slide.title ? slide.titleEnd : slide.titleEndBn
  const Title = isHeadline ? 'h1' : 'p'
  return (
    <div translate="no">
      <Title className={cn('text-balance font-bold', small ? 'text-2xl' : 'text-[2.125rem] leading-[1.32] sm:text-5xl sm:leading-[1.3] xl:text-[3.5rem] xl:leading-[1.28]')}>
        {title} {end ? <span className="block text-ironman-red">{end}</span> : null}
      </Title>
      {text ? <p className={cn('max-w-xl text-muted', small ? 'mt-2' : 'mt-4 text-lg')}>{text}</p> : null}
    </div>
  )
}

export function HeroPicture({ slide, isShown = true }: { slide: Pick<HeroSlide, 'drawing' | 'pictureId'>; isShown?: boolean }) {
  return (
    <div className={cn('absolute inset-0 transition-all duration-700', !isShown && 'invisible scale-95 opacity-0')}>
      {slide.pictureId ? (
        <div className="card h-full p-2.5 sm:p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- it comes from the backend, small already */}
          <img src={pictureUrl(slide.pictureId)} alt="" className="h-full w-full rounded-2xl object-cover" />
        </div>
      ) : (
        <>
          <Balls />
          <div className="grid h-full animate-float place-items-center pb-14 pl-[8%] will-change-transform">
            <HeroDrawing drawing={slide.drawing} className="w-[min(25rem,80%)]" />
          </div>
        </>
      )}
    </div>
  )
}

/** The first time that a customer can still book. */
function NextPickup({ data }: { data: LandingData | null }) {
  const visit = data && firstVisit(data.days, today())
  const window = visit && data.days.find((one) => one.day === visit.day)?.windows.find((one) => one.id === visit.windowId)
  return window ? <Badge label={`Earliest pickup: ${dayText(visit.day)}, from ${hourText(window.startsAt)}`} tone="green" pulse className="mb-4 whitespace-normal px-3.5 py-1.5 sm:px-4 sm:text-sm" /> : null
}

/** A real price of today, a shirt if there is one. */
function PriceExample({ data }: { data: LandingData | null }) {
  const language = useLocale()
  if (!data) return null
  const prices = data.pricing.flatMap((cell) => {
    const [work, cloth] = [data.categories.find((one) => one.id === cell.serviceCategoryId), data.clothingTypes.find((one) => one.id === cell.clothingTypeId)]
    return work && cloth ? [{ work, cloth, price: cell.price }] : []
  })
  const example = prices.find(({ work, cloth }) => work.code === 'wash_iron' && cloth.name === 'Shirt') ?? prices[0]
  if (!example) return null
  return (
    <div className="card absolute right-0 top-0 flex items-center gap-3 p-2.5 pr-5">
      <span className="tile">
        <ClothIcon name={example.cloth.name} className="h-5 w-5" />
      </span>
      <div>
        <p className="text-lg font-bold leading-6">{formatBdt(example.price)}</p>
        <p className="text-xs text-muted" translate="no">
          {nameIn(example.cloth, language)}, {nameIn(example.work, language)}
        </p>
      </div>
    </div>
  )
}

/** What a customer sees while the clothes are here. */
function OrderExample() {
  return (
    <div className="card absolute bottom-0 left-0 w-[min(20rem,92%)] px-4 pb-3 pt-4 sm:w-80">
      <div className="mb-1 flex items-center justify-between gap-3">
        <p className="font-bold">Your order</p>
        <StatusBadge status="ironing" />
      </div>
      <OrderTrack status="ironing" />
      <p className="mt-1 text-sm text-muted">Return Tomorrow, 10 am – 12 pm</p>
    </div>
  )
}
