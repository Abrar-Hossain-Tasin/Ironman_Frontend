'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { BadgePercent, Check, ChevronRight, Copy, Gift, Megaphone, type LucideIcon } from 'lucide-react'
import { useLocale } from 'next-intl'
import { Balls } from '@/components/public/drawings'
import { mainButton, plainButton } from '@/components/ui/form'
import { CloseButton, Overlay } from '@/components/ui/modal'
import { apiFetch, endpoints } from '@/lib/api'
import { dayText, today } from '@/lib/days'
import { markSeen, pictureUrl, stillRuns, unseen, written } from '@/lib/landing'
import { isApp } from '@/lib/phone'
import { cn } from '@/lib/utils'
import type { Announcement, LandingResponse, NewsKind } from '@/types'

export const newsKinds: Record<NewsKind, { label: string; icon: LucideIcon; color: string }> = {
  notice: { label: 'Notice', icon: Megaphone, color: 'bg-ironman-navy' },
  promotion: { label: 'Promotion', icon: Gift, color: 'bg-main' },
  sale: { label: 'Sale', icon: BadgePercent, color: 'bg-main' }
}

type NewsProps = {
  news: Announcement[]
  /** The box opens by itself, as soon as somebody comes in. */
  opens: boolean
  className?: string
}

/** What the office announces: a line that stays, and the box that belongs to it. Without news there is nothing. */
export function News({ news, opens, className }: NewsProps) {
  const language = useLocale()
  const [box, setBox] = useState<Announcement[]>([])
  const running = news.filter(stillRuns)

  useEffect(() => {
    if (opens) setBox(unseen(news.filter(stillRuns)))
  }, [news, opens])

  if (!running.length) return null

  function close() {
    markSeen(running)
    setBox([])
  }

  const { label, icon: Icon, color } = newsKinds[running[0].kind]
  return (
    <div className={className}>
      {/* Above the bar of the page, whose light would fall on the coloured line */}
      <button type="button" onClick={() => setBox(running)} aria-haspopup="dialog" className={cn('relative z-40 flex min-h-12 w-full items-center gap-3 rounded-3xl px-4 py-2.5 text-left font-bold text-white shadow-out transition hover:brightness-110 sm:px-5', color)}>
        <Icon className="h-5 w-5 flex-none" aria-hidden />
        <span className="sr-only">{label}</span>
        <span className="min-w-0 flex-1 truncate" translate="no">
          {written(running[0], language).title}
        </span>
        {running.length > 1 ? <span className="flex-none rounded-full bg-white/20 px-2.5 py-0.5 text-sm">+{running.length - 1}</span> : null}
        <span className="flex flex-none items-center gap-1 text-sm">
          <span>View details</span>
          <ChevronRight className="h-4 w-4" aria-hidden />
        </span>
      </button>
      {box.length ? <NewsBox news={box} onClose={close} /> : null}
    </div>
  )
}

/** On the customer's own first page. The app has no landing page, so there the box opens here. */
export function CustomerNews() {
  const [news, setNews] = useState<Announcement[]>([])

  useEffect(() => {
    // Without an answer there is no news, and the page is complete without it
    apiFetch<LandingResponse>(endpoints.landing).then((landing) => setNews(landing.announcements), () => {})
  }, [])

  return <News news={news} opens={isApp} className="mb-6" />
}

/** One announcement after the other. The office opens it too, to see what the customers will see. */
export function NewsBox({ news, onClose }: { news: Announcement[]; onClose: () => void }) {
  const language = useLocale()
  const [index, setIndex] = useState(0)
  const one = news[index]
  const { label, icon: Icon, color } = newsKinds[one.kind]
  const { title, text } = written(one, language)

  /* eslint-disable @next/next/no-img-element -- the pictures come from the backend, small already */
  return (
    <Overlay label={title} onClose={onClose} closeOutside>
      <div className={cn('relative h-36 flex-none overflow-hidden', one.pictureId ? 'h-[min(40dvh,20rem)] bg-soft-line' : color)}>
        {one.pictureId ? (
          <>
            <img src={pictureUrl(one.pictureId)} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl" />
            <img src={pictureUrl(one.pictureId)} alt="" className="absolute inset-0 h-full w-full object-contain" />
          </>
        ) : (
          <>
            <Balls className="bg-white/15 shadow-none" />
            <span className="absolute inset-0 m-auto grid h-20 w-20 place-items-center rounded-3xl bg-soft text-ironman-red">
              <Icon className="h-10 w-10" strokeWidth={1.75} aria-hidden />
            </span>
          </>
        )}
        <CloseButton onClose={onClose} className="absolute right-3 top-3 shadow-none" />
      </div>
      <div key={one.id} className="animate-appear space-y-3 overflow-y-auto overscroll-contain p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="pill text-ironman-red-dark">{label}</span>
          {one.lastDay ? <span className="text-sm font-bold">{one.lastDay === today() ? 'Today only' : `Until ${dayText(one.lastDay, false)}`}</span> : null}
        </div>
        <h2 className="text-2xl font-bold" translate="no">
          {title}
        </h2>
        {text ? (
          <p className="whitespace-pre-line text-muted" translate="no">
            {text}
          </p>
        ) : null}
        {one.couponCode ? <CouponCode key={one.couponCode} code={one.couponCode} /> : null}
        <div className="flex gap-3 pt-2 empty:hidden">
          {index < news.length - 1 ? (
            <button type="button" onClick={() => setIndex(index + 1)} className={`${plainButton} min-h-12 flex-1`}>
              Next
            </button>
          ) : null}
          {one.kind === 'notice' ? null : (
            <Link href="/customer/orders/new" onClick={onClose} className={`${mainButton} min-h-12 flex-1`}>
              Book a pickup
            </Link>
          )}
        </div>
      </div>
    </Overlay>
  )
}

function CouponCode({ code }: { code: string }) {
  const [isCopied, setIsCopied] = useState(false)
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-ironman-red/40 py-2 pl-4 pr-2">
      <p>
        <span className="block text-sm text-muted">Coupon</span>
        <strong className="select-all break-all text-xl" translate="no">
          {code}
        </strong>
      </p>
      {/* Not there on an address without https. The code can be marked by hand then */}
      {navigator.clipboard ? (
        <button type="button" onClick={() => navigator.clipboard.writeText(code).then(() => setIsCopied(true), () => {})} className="btn-text flex-none px-3">
          {isCopied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          <span>{isCopied ? 'Copied' : 'Copy'}</span>
        </button>
      ) : null}
    </div>
  )
}
