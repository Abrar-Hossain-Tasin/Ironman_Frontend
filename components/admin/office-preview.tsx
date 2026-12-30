'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Bell } from 'lucide-react'
import { HomeBanner } from '@/components/customer/home-banner'
import { SiteHeader } from '@/components/layout/site-header'
import { Hero } from '@/components/public/hero'
import { Promises } from '@/components/public/landing-page'
import { Banners, News, NewsInside } from '@/components/public/news'
import { Choice } from '@/components/ui/choice'
import { mainButton } from '@/components/ui/form'
import { Icon } from '@/components/ui/icon'
import { Modal, overlayBack, overlayBox } from '@/components/ui/modal'
import { apiFetch } from '@/lib/api'
import { dayText } from '@/lib/days'
import { bannersOf, loadLanding, pictureUrl, whyNewsHidden, whySlideHidden, type LandingData } from '@/lib/landing'
import { customerMenu } from '@/lib/menu'
import { cn } from '@/lib/utils'
import type { Announcement, HeroSlide, OfficeAnnouncement, OfficeLanding } from '@/types'

type Place = 'computer' | 'phone' | 'app'
type View = 'page' | 'box'

const places: [Place, string][] = [['computer', 'Computer'], ['phone', 'Phone'], ['app', 'App']]
const views: [View, string][] = [['page', 'On the page'], ['box', 'Opened']]
/** Usual screens, in the pixels that the page itself counts. */
const sizes: Record<Place, [number, number]> = { computer: [1280, 800], phone: [390, 780], app: [390, 780] }
/** What stands above and below the screen in the box. */
const AROUND = 330

const slideReasons = {
  off: 'This slide is switched off, so customers do not see it.',
  heroOff: 'The hero section is switched off, so customers do not see this slide.',
  notFirst: 'The slides do not move, so customers see only the first active one, and that is another slide.',
  tooMany: 'Customers see only the first six active slides, and this one comes later.'
}

type ShownProps = { all: OfficeLanding; /** Not saved yet. */ isDraft?: boolean; onClose: () => void }

export function SlidePreview({ slide, all, isDraft, onClose }: ShownProps & { slide: HeroSlide & { active: boolean } }) {
  const [place, setPlace] = useState<Place>('computer')
  const data = useLandingData()
  const why = whySlideHidden(slide, all)
  return (
    <PreviewBox place={place} onPlace={setPlace} isDraft={isDraft} why={why && slideReasons[why]} onClose={onClose}>
      {place === 'app' ? (
        <AppPage banner={<HomeBanner landing={{ heroShown: true, slides: [slide], announcements: [] }} isOneOfMany={bannersBeside(all, slide.id) > 0} />} />
      ) : (
        <>
          <SiteHeader asVisitor />
          <Hero slides={[slide]} data={data} />
          <Promises className="relative z-10 -mt-10 pb-12 lg:-mt-14" />
        </>
      )}
    </PreviewBox>
  )
}

export function NewsPreview({ news, dates, all, isDraft, onClose }: ShownProps & { news: Announcement; dates: Pick<OfficeAnnouncement, 'active' | 'firstDay' | 'lastDay'> }) {
  const [place, setPlace] = useState<Place>('computer')
  const [view, setView] = useState<View>(news.opens ? 'box' : 'page')
  const size = usePictureSize(news.pictureId)
  const one = { ...news, ...size }
  /** The page leaves out what is over, but here it is shown all the same. */
  const running = [{ ...one, lastDay: null }]
  const why = whyNewsHidden(dates)
  const reason = why === 'off' ? 'This is switched off, so customers do not see it.' : why === 'over' ? 'Its last day is over, so customers do not see it any more.' : why ? `Customers see this from ${dayText(dates.firstDay, false)}.` : null
  return (
    <PreviewBox place={place} onPlace={setPlace} isDraft={isDraft} why={reason} onClose={onClose} more={<Choice label="What customers see" options={views} chosen={[view]} onChoose={setView} />}>
      {place === 'app' ? (
        <AppPage
          line={<News news={running} opens={false} line="notices" className="mb-6" />}
          banner={<HomeBanner landing={{ heroShown: false, slides: [], announcements: running }} isOneOfMany={bannersBeside(all, news.id) > 0} />}
        />
      ) : (
        <>
          <News news={running} opens={false} wide />
          <SiteHeader asVisitor />
          {all.heroShown ? <p className="navy grid h-40 place-items-center text-lg font-bold text-white/80">Hero section</p> : null}
          <Banners news={running} className={all.heroShown ? 'pt-12' : 'py-8'} />
          <div className="container-page grid gap-5 py-12 sm:grid-cols-3" aria-hidden>
            <Blank className="h-40" />
            <Blank className="h-40" />
            <Blank className="h-40" />
          </div>
        </>
      )}
      {view === 'box' ? (
        <div className={overlayBack}>
          <div className={cn(overlayBox, one.wholePicture && 'sm:max-w-xl')}>
            <NewsInside news={[one]} onClose={onClose} />
          </div>
        </div>
      ) : null}
    </PreviewBox>
  )
}

/** Other banners that stand beside this one in the app. Then each of them is a little narrower. */
function bannersBeside({ heroShown, heroMoves, slides, announcements }: OfficeLanding, id: string) {
  const running = announcements.filter((one) => one.state === 'running').map((one) => ({ ...one, pictureWidth: null, pictureHeight: null, couponCode: null }))
  const active = slides.filter((one) => one.active).slice(0, heroMoves ? undefined : 1)
  const banners = bannersOf({ heroShown, slides: active, announcements: running })
  return [...banners.offers, ...banners.slides].filter((one) => one.id !== id).length
}

type PreviewBoxProps = { place: Place; onPlace: (place: Place) => void; isDraft?: boolean; why: string | null; more?: ReactNode; onClose: () => void; children: ReactNode }

function PreviewBox({ place, onPlace, isDraft = false, why, more, onClose, children }: PreviewBoxProps) {
  return (
    <Modal title="Preview" wide="screen" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-x-10 gap-y-4">
          <Choice label="Where" options={places} chosen={[place]} onChoose={onPlace} />
          {more}
        </div>
        {why ? <p className="rounded-lg border border-warn/25 bg-warn-soft px-4 py-3 font-bold">{why}</p> : null}
        <Screen key={place} size={sizes[place]} onClose={onClose}>
          {children}
        </Screen>
        {isDraft ? <p className="text-sm text-muted">Only you see this. Customers see nothing of it before you save.</p> : null}
      </div>
    </Modal>
  )
}

/**
 * A screen of its own size inside the page, made smaller until it fits. It is a frame, because only there the page
 * asks for the width of the screen that is shown, and not for the one of the office. The parts in it are the real ones.
 */
function Screen({ size: [width, height], onClose, children }: { size: [number, number]; onClose: () => void; children: ReactNode }) {
  const room = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)
  const [body, setBody] = useState<HTMLElement | null>(null)

  useEffect(() => {
    const fit = () => room.current && setScale(Math.min(1, room.current.clientWidth / width, Math.max(360, window.innerHeight - AROUND) / height))
    const watcher = new ResizeObserver(fit)
    if (room.current) watcher.observe(room.current)
    window.addEventListener('resize', fit)
    return () => {
      watcher.disconnect()
      window.removeEventListener('resize', fit)
    }
  }, [width, height])

  /** The frame is empty at first. It gets the language, the colours and the styles of this page. */
  async function dress(inside: Document | null) {
    if (!inside) return
    const { lang, className, style } = document.documentElement
    Object.assign(inside.documentElement, { lang, className })
    inside.documentElement.style.cssText = style.cssText
    inside.addEventListener('keydown', (event) => event.key === 'Escape' && onClose())
    const styles = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((one) => one.cloneNode(true) as HTMLElement)
    const loaded = styles.filter((one) => one.tagName === 'LINK').map((one) => new Promise((done) => ['load', 'error'].forEach((end) => one.addEventListener(end, done))))
    inside.head.append(...styles)
    await Promise.all(loaded)
    setBody(inside.body)
  }

  return (
    <div ref={room}>
      <div className="mx-auto overflow-hidden rounded-xl border border-edge bg-surface" style={{ width: width * scale, height: height * scale }}>
        {/* The keyboard passes it by: nothing in it can be pressed */}
        <iframe title="Preview" tabIndex={-1} srcDoc="<!doctype html>" onLoad={(event) => void dress(event.currentTarget.contentDocument)} className="block origin-top-left" style={{ width, height, transform: `scale(${scale})` }} />
      </div>
      {body
        ? createPortal(
            // It only shows. A tap on a link or a button in it leads nowhere
            <div
              onClickCapture={(event) => {
                event.preventDefault()
                event.stopPropagation()
              }}
            >
              {children}
            </div>,
            body
          )
        : null}
    </div>
  )
}

/** The customer's first page in the app. What does not belong to the preview is only a grey place. */
function AppPage({ line, banner }: { line?: ReactNode; banner: ReactNode }) {
  return (
    <div className="min-h-dvh bg-page pb-24">
      <header className="navy">
        <div className="container-page flex min-h-[4.5rem] items-center gap-3 py-3">
          <p className="min-w-0 flex-1 text-2xl font-bold leading-tight">My dashboard</p>
          <span className="btn-round">
            <Bell className="h-5 w-5" aria-hidden />
          </span>
        </div>
      </header>
      <div className="container-page pt-5">
        {line}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          <Blank className="h-36" />
          <span className={`${mainButton} min-h-14 text-base`}>Book a pickup</span>
          {banner}
          <div className="grid grid-cols-2 gap-4" aria-hidden>
            <Blank className="h-24" />
            <Blank className="h-24" />
          </div>
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-0 flex bg-surface shadow-dock">
        {customerMenu.map((item, index) => (
          <span key={item.href} className={cn('flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-center text-[0.8125rem] font-bold leading-tight text-muted', index === 0 && 'text-ironman-red-dark shadow-here-top')}>
            <Icon name={item.icon} className="h-6 w-6 flex-none" aria-hidden />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  )
}

const Blank = ({ className }: { className: string }) => <div className={cn('rounded-xl border border-line bg-line/40', className)} aria-hidden />

/** The prices and the next pickup of today, as on the landing page. Without an answer the preview is complete without them. */
function useLandingData() {
  const [data, setData] = useState<LandingData | null>(null)
  useEffect(() => {
    let isHere = true
    loadLanding(apiFetch).then((answer) => isHere && setData(answer), () => {})
    return () => {
      isHere = false
    }
  }, [])
  return data
}

/** The backend tells the customers' pages how big a picture is. The office asks the picture itself. */
function usePictureSize(id: string | null) {
  const [size, setSize] = useState<Pick<Announcement, 'pictureWidth' | 'pictureHeight'>>({ pictureWidth: null, pictureHeight: null })
  useEffect(() => {
    if (!id) return
    const picture = new Image()
    picture.onload = () => setSize({ pictureWidth: picture.naturalWidth, pictureHeight: picture.naturalHeight })
    picture.src = pictureUrl(id)
    return () => {
      picture.onload = null
    }
  }, [id])
  return size
}
