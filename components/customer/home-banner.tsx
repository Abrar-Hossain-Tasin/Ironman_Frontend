'use client'

import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { useLocale } from 'next-intl'
import { HeroDrawing, Steam } from '@/components/public/drawings'
import { NewsBox, newsKinds } from '@/components/public/news'
import { WholePicture } from '@/components/public/whole-picture'
import { bannersOf, pictureUrl, written } from '@/lib/landing'
import { cn } from '@/lib/utils'
import type { Announcement, HeroSlide, LandingResponse } from '@/types'

/**
 * In the app, on the customer's first page: the offers and the hero of the landing page, small and side by side.
 * The office writes them once, for website and app. A finger moves them, nothing moves by itself.
 * @param isOneOfMany For the preview of the office: there are others that are not shown here
 */
export function HomeBanner({ landing, isOneOfMany = false }: { landing: LandingResponse; isOneOfMany?: boolean }) {
  const [open, setOpen] = useState<Announcement | null>(null)
  const { offers, slides } = bannersOf(landing)
  const count = offers.length + slides.length
  if (!count) return null

  // The next one looks in from the side, so everybody sees that there is more
  const place = cn('flex flex-none snap-center', count > 1 || isOneOfMany ? 'w-[88%]' : 'w-full')
  return (
    <section aria-label="News and offers">
      <ul className="-mx-[min(1rem,5vw)] flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-[min(1rem,5vw)] [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        {offers.map((offer) => (
          <li key={offer.id} className={place}>
            <button type="button" onClick={() => setOpen(offer)} aria-haspopup="dialog" className={cn(banner, offer.pictureId && offer.wholePicture ? 'bg-line' : 'navy !outline-white')}>
              <OfferInside offer={offer} />
            </button>
          </li>
        ))}
        {slides.map((slide) => (
          <li key={slide.id} className={place}>
            <Link href="/customer/orders/new" className={cn(banner, 'border border-line bg-surface')}>
              <SlideInside slide={slide} />
            </Link>
          </li>
        ))}
        {isOneOfMany ? <li className={cn(place, 'rounded-xl bg-line')} aria-hidden /> : null}
      </ul>
      {open ? <NewsBox news={[open]} onClose={() => setOpen(null)} /> : null}
    </section>
  )
}

const banner = 'relative flex min-h-36 w-full items-stretch overflow-hidden rounded-xl text-left -outline-offset-4'

function OfferInside({ offer }: { offer: Announcement }) {
  const language = useLocale()
  const { label, icon: Icon } = newsKinds[offer.kind]
  const { title } = written(offer, language)
  if (offer.pictureId && offer.wholePicture) return <Design id={offer.pictureId} alt={title ?? label} />
  return (
    <>
      <Steam />
      <Words
        more={
          <span className="mt-2 flex items-center gap-1 text-sm font-bold">
            View details
            <ChevronRight className="h-4 w-4" aria-hidden />
          </span>
        }
      >
        <span className="mark mb-2 inline-block text-sm">{label}</span>
        {title ? (
          <span className="block" translate="no">
            {title}
          </span>
        ) : null}
      </Words>
      <Side pictureId={offer.pictureId}>
        <span className="grid h-16 w-16 place-items-center rounded-full bg-surface text-ironman-red">
          <Icon className="h-8 w-8" strokeWidth={1.75} aria-hidden />
        </span>
      </Side>
    </>
  )
}

function SlideInside({ slide }: { slide: HeroSlide }) {
  const language = useLocale()
  const { title } = written(slide, language)
  const end = language !== 'bn' && slide.title ? slide.titleEnd : slide.titleEndBn
  if (slide.pictureId && (slide.wholePicture || !title)) return <Design id={slide.pictureId} alt={title ?? 'Book a pickup'} />
  return (
    <>
      <Words>
        <span translate="no">
          {title} {end ? <span className="block text-ironman-red-dark">{end}</span> : null}
        </span>
      </Words>
      <Side pictureId={slide.pictureId}>
        <HeroDrawing drawing={slide.drawing} className="w-24" />
      </Side>
    </>
  )
}

/** A design of the shop, as high as the banners beside it. */
function Design({ id, alt }: { id: string; alt: string }) {
  return (
    <span className="absolute inset-0">
      <WholePicture id={id} alt={alt} className="h-full" />
    </span>
  )
}

function Words({ children, more }: { children: ReactNode; more?: ReactNode }) {
  return (
    <span className="relative min-w-0 flex-1 self-center py-4 pl-5 pr-2">
      <span className="line-clamp-4 text-lg font-bold leading-snug">{children}</span>
      {more}
    </span>
  )
}

/** Beside the words: the picture of the office, or a drawing. */
function Side({ pictureId, children }: { pictureId: string | null; children: ReactNode }) {
  return (
    <span className="relative grid w-[38%] flex-none place-items-center">
      {pictureId ? (
        // eslint-disable-next-line @next/next/no-img-element -- it comes from the backend, small already
        <img src={pictureUrl(pictureId)} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        children
      )}
    </span>
  )
}
