'use client'

import Link from 'next/link'
import { useRef, useState, type TouchEvent } from 'react'
import { ArrowRight, ListChecks, Pause, Play } from 'lucide-react'
import { useLocale } from 'next-intl'
import { firstVisit } from '@/components/orders/visit-picker'
import { Steam } from '@/components/public/drawings'
import { PhonePreview } from '@/components/public/phone-preview'
import { WholePicture } from '@/components/public/whole-picture'
import { ClothIcon } from '@/components/ui/cloth-icon'
import { mainButton, plainButton } from '@/components/ui/form'
import { Badge } from '@/components/ui/status-badge'
import { dayText, hourText, today } from '@/lib/days'
import { firstSlide, nameIn, pictureUrl, pricesOf, written, type LandingData } from '@/lib/landing'
import { cn, formatBdt } from '@/lib/utils'
import type { HeroSlide } from '@/types'

/** So far has a finger to go, in pixels, before it means the next slide. */
const SWIPE = 45

/**
 * The top of the landing page. With more than one slide it moves: the red line below the buttons grows, and at its end the next one comes.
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
      className="group relative touch-pan-y touch-pinch-zoom overflow-hidden"
      onTouchStart={(event) => (touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY })}
      onTouchEnd={onTouchEnd}
    >
      <RedField className="hidden lg:block" />
      <div className="container-page relative grid grid-cols-[minmax(0,1fr)] lg:min-h-[40rem] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-10">
        <div className="pb-8 pt-9 sm:pt-14 lg:self-center lg:pb-24 lg:pt-10">
          <div data-words>
            {/* All slides lie on each other, so the buttons below stay where they are. A short one has its empty space above.
                The old words go first and then the new ones come, or for a moment nobody can read either */}
            <div className="grid items-end">
              {slides.map((slide, index) => (
                <div key={slide.id} className={cn('transition-all [grid-area:1/1]', index === now ? 'delay-200 duration-500' : 'invisible translate-y-3 opacity-0 duration-200')}>
                  <NextPickup data={data} />
                  {/* A design of the shop has its words inside. Beside it stands what the shop always says */}
                  <HeroWords slide={slide.titleBn ? slide : firstSlide} isHeadline={index === now} />
                </div>
              ))}
            </div>
            <BookOrTrack className="mt-8" />
          </div>
          {moves ? (
            <div className="mt-6 flex items-center lg:mt-10">
              {slides.map((slide, index) => (
                <button key={slide.id} type="button" onClick={() => setNow(index)} aria-label={`Picture ${index + 1}`} aria-current={index === now} className="grid h-11 min-w-8 place-items-center rounded-lg pr-2">
                  <span className={cn('block h-1.5 overflow-hidden rounded-full bg-edge/40 transition-[width] duration-300', index === now ? 'w-12' : 'w-6')}>
                    {index === now ? (
                      <span
                        onAnimationEnd={() => go(1)}
                        className={cn('block h-full origin-left rounded-full bg-ironman-red', !isStopped && 'animate-fill group-has-[[data-words]:hover]:[animation-play-state:paused]')}
                      />
                    ) : null}
                  </span>
                </button>
              ))}
              <button type="button" onClick={() => setIsStopped(!isStopped)} aria-label={isStopped ? 'Resume the slideshow' : 'Pause the slideshow'} className="grid h-11 w-11 place-items-center rounded-full text-muted hover:text-ironman-red-dark motion-reduce:hidden">
                {isStopped ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />}
              </button>
            </div>
          ) : null}
        </div>

        <div className="relative -mx-[min(1rem,5vw)] h-[25rem] sm:-mx-6 sm:h-[28rem] lg:mx-0 lg:h-auto">
          <BelowWords />
          <div className={cn('absolute inset-0 transition-all duration-700', slides[now].pictureId && 'invisible translate-y-6 opacity-0')} aria-hidden>
            <PhonePreview drawing={slides[now].drawing} data={data} className="absolute left-1/2 top-9 -translate-x-1/2 lg:top-14" />
            <PriceExample data={data} />
            <div className="card absolute right-[4%] top-52 hidden animate-float items-center gap-3 p-3 pr-5 shadow-lift [animation-delay:-3s] sm:flex lg:-right-2 lg:top-64 xl:right-0">
              <span className="tile bg-good-soft text-good">
                <ListChecks className="h-5 w-5" />
              </span>
              <p className="font-bold">Verified count</p>
            </div>
          </div>
          {slides.map((slide, index) => (slide.pictureId ? <OwnPicture key={slide.id} id={slide.pictureId} isWhole={slide.wholePicture} isShown={index === now} /> : null))}
        </div>
      </div>
    </section>
  )
}

/** The red place on the right of a big screen. */
export function RedField({ className }: { className?: string }) {
  return (
    <div className={cn('absolute inset-y-0 right-0 w-[47%] overflow-hidden', className)} aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d="M34 0H100V100H0C16 78 30 52 34 0Z" className="fill-ironman-red" />
      </svg>
      <Steam className="left-1/4" />
    </div>
  )
}

/** On a phone the red place lies below the words. */
function BelowWords() {
  return (
    <div className="absolute inset-0 overflow-hidden lg:hidden" aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d="M0 34C30 32 70 22 100 4V100H0Z" className="fill-ironman-red" />
      </svg>
      <Steam className="top-1/3" />
    </div>
  )
}

/** @param onDark On the dark blue place of a page without hero */
export function BookOrTrack({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  return (
    <div className={cn('flex flex-wrap gap-3 sm:gap-4', className)}>
      <Link href="/customer/orders/new" className={cn(mainButton, 'min-h-14 min-w-0 flex-auto px-3 sm:flex-none sm:px-8 sm:text-base', onDark && 'hover:brightness-110')}>
        Book a pickup
      </Link>
      <Link href="/track" className={cn(plainButton, 'min-h-14 min-w-0 flex-auto px-3 sm:flex-none sm:px-8 sm:text-base', onDark && 'border-white/60 bg-transparent text-white hover:border-white hover:bg-white/10 hover:text-white active:bg-white/20')}>
        Track your order
        <ArrowRight className="hidden h-5 w-5 sm:block" aria-hidden />
      </Link>
    </div>
  )
}

const sizes = {
  /** In the form of the office. */
  small: 'text-2xl',
  medium: 'text-[1.875rem] leading-[1.35] [&:lang(en)]:text-[1.7rem] sm:[&:lang(en)]:text-4xl sm:text-4xl lg:[&:lang(en)]:text-[2.75rem] sm:leading-[1.35] lg:text-[2.75rem] lg:leading-[1.3]',
  /** English words are longer than Bangla ones, so they are smaller on a phone and beside the picture. */
  big: 'text-[2.125rem] leading-[1.32] [&:lang(en)]:text-[1.7rem] sm:[&:lang(en)]:text-5xl sm:text-5xl sm:leading-[1.3] xl:text-[3.5rem] xl:leading-[1.28] lg:[&:lang(en)]:text-4xl lg:[&:lang(en)]:leading-tight xl:[&:lang(en)]:text-[2.875rem] xl:[&:lang(en)]:leading-tight'
}

type HeroWordsProps = { slide: HeroSlide; isHeadline?: boolean; onDark?: boolean; size?: keyof typeof sizes }

/** The slide that is shown is the headline of the page. The office sees the words like this too, smaller, while it writes them. */
export function HeroWords({ slide, isHeadline = false, onDark = false, size = 'big' }: HeroWordsProps) {
  const language = useLocale()
  const { title, text } = written(slide, language)
  const end = language !== 'bn' && slide.title ? slide.titleEnd : slide.titleEndBn
  const Title = isHeadline ? 'h1' : 'p'
  return (
    <div translate="no">
      <Title className={cn('text-balance font-bold', sizes[size])}>
        {title} {end ? <span className={cn('block', onDark ? 'text-[#ff8c95]' : 'text-ironman-red')}>{end}</span> : null}
      </Title>
      {text ? <p className={cn('max-w-xl', onDark ? 'text-white/80' : 'text-muted', size === 'small' ? 'mt-2' : 'mt-4 text-lg')}>{text}</p> : null}
    </div>
  )
}

function OwnPicture({ id, isWhole, isShown }: { id: string; isWhole: boolean; isShown: boolean }) {
  return (
    <div className={cn('absolute inset-x-4 bottom-16 top-6 transition-all duration-700 sm:inset-x-10 lg:inset-x-0 lg:bottom-28 lg:top-14', !isShown && 'invisible scale-95 opacity-0')}>
      <div className="card h-full p-2 shadow-lift sm:p-2.5">
        {isWhole ? (
          <WholePicture id={id} className="h-full rounded-lg" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- it comes from the backend, small already
          <img src={pictureUrl(id)} alt="" className="h-full w-full rounded-lg object-cover" />
        )}
      </div>
    </div>
  )
}

/** The first time that a customer can still book. */
export function NextPickup({ data }: { data: LandingData | null }) {
  const visit = data && firstVisit(data.days, today())
  const window = visit && data.days.find((one) => one.day === visit.day)?.windows.find((one) => one.id === visit.windowId)
  return window ? <Badge label={`Earliest pickup: ${dayText(visit.day)}, from ${hourText(window.startsAt)}`} tone="green" pulse className="mb-4 whitespace-normal px-3.5 py-1.5 sm:px-4 sm:text-sm" /> : null
}

/** A real price of today, a shirt if there is one. */
function PriceExample({ data }: { data: LandingData | null }) {
  const language = useLocale()
  const prices = data ? pricesOf(data) : []
  const example = prices.find(({ work, cloth }) => work.code === 'wash_iron' && cloth.name === 'Shirt') ?? prices[0]
  if (!example) return null
  return (
    <div className="card absolute left-[4%] top-24 hidden animate-float items-center gap-3 p-3 pr-5 shadow-lift sm:flex lg:-left-4 lg:top-44 xl:left-2">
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
