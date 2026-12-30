'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { BadgePercent, ChevronRight, Gift, Megaphone, type LucideIcon } from 'lucide-react'
import { useLocale } from 'next-intl'
import { Steam } from '@/components/public/drawings'
import { WholePicture } from '@/components/public/whole-picture'
import { CopyButton } from '@/components/ui/copy-button'
import { mainButton, plainButton } from '@/components/ui/form'
import { CloseButton, Overlay } from '@/components/ui/modal'
import { dayText, today } from '@/lib/days'
import { markSeen, stillRuns, unseen, written } from '@/lib/landing'
import { cn } from '@/lib/utils'
import type { Announcement, NewsKind } from '@/types'

export const newsKinds: Record<NewsKind, { label: string; icon: LucideIcon }> = {
  notice: { label: 'Notice', icon: Megaphone },
  promotion: { label: 'Promotion', icon: Gift },
  sale: { label: 'Sale', icon: BadgePercent }
}

type NewsProps = {
  news: Announcement[]
  /** The box opens by itself, as soon as somebody comes in. */
  opens: boolean
  /** In the app the offers have a banner of their own, so there the line is only for notices. */
  line?: 'all' | 'notices'
  /** At the very top of the website, from one side to the other. */
  wide?: boolean
  className?: string
}

/** What the office announces: a line that stays, and the box that belongs to it. Without news there is nothing. */
export function News({ news, opens, line = 'all', wide = false, className }: NewsProps) {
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

  const openBox = box.length ? <NewsBox news={box} onClose={close} /> : null
  const inLine = line === 'all' ? running : running.filter((one) => one.kind === 'notice')
  if (!inLine.length) return openBox

  const { label, icon: Icon } = newsKinds[inLine[0].kind]
  const { title } = written(inLine[0], language)
  return (
    <div className={className}>
      <button type="button" onClick={() => setBox(inLine)} aria-haspopup="dialog" className={cn('navy w-full overflow-hidden text-left font-bold transition hover:brightness-125', wide ? '!outline-white -outline-offset-4' : 'rounded-xl')}>
        {/* Like the line of the services on the card: a red block that says what it is, and the rest dark blue */}
        <span className={cn('flex min-h-12 items-stretch gap-3', wide ? 'container-page' : 'pr-4 sm:pr-5')}>
          <span className="flex flex-none items-center gap-2 bg-ironman-red px-3 text-sm sm:px-4">
            <Icon className="h-5 w-5 flex-none" aria-hidden />
            <span className={cn(title && 'sr-only sm:not-sr-only')}>{label}</span>
          </span>
          <span className="flex min-w-0 flex-1 items-center py-2">
            {title ? (
              <span className="line-clamp-2 leading-tight" translate="no">
                {title}
              </span>
            ) : null}
          </span>
          {inLine.length > 1 ? <span className="flex-none self-center rounded-full bg-white/20 px-[min(0.625rem,2vw)] py-0.5 text-[min(0.9375rem,4.7vw)]">+{inLine.length - 1}</span> : null}
          <span className="flex flex-none items-center gap-1 text-sm">
            <span className="sr-only sm:not-sr-only">View details</span>
            <ChevronRight className="h-4 w-4" aria-hidden />
          </span>
        </span>
      </button>
      {openBox}
    </div>
  )
}

/** Designs of the shop, as wide as the page. A click opens what belongs to one: its coupon, its last day and the way to book. */
export function Banners({ news, className }: { news: Announcement[]; className?: string }) {
  const language = useLocale()
  const [open, setOpen] = useState<Announcement | null>(null)
  const shown = news.flatMap((one) => (one.onPage && one.pictureId && stillRuns(one) ? [{ one, pictureId: one.pictureId }] : []))
  if (!shown.length) return null
  return (
    <section className={cn('container-page', className)} aria-label="News and offers">
      <ul className={cn('grid gap-5', shown.length > 1 && 'sm:grid-cols-2')}>
        {shown.map(({ one, pictureId }) => (
          <li key={one.id}>
            <button type="button" onClick={() => setOpen(one)} aria-haspopup="dialog" className="card block w-full overflow-hidden transition hover:shadow-lift">
              <WholePicture
                id={pictureId}
                alt={written(one, language).title ?? newsKinds[one.kind].label}
                width={one.pictureWidth}
                height={one.pictureHeight}
                className={cn('max-h-[30rem]', shown.length > 1 && 'sm:h-72 lg:h-80')}
              />
            </button>
          </li>
        ))}
      </ul>
      {open ? <NewsBox news={[open]} onClose={() => setOpen(null)} /> : null}
    </section>
  )
}

type NewsBoxProps = { news: Announcement[]; onClose: () => void }

/** One announcement after the other. */
export function NewsBox({ news, onClose }: NewsBoxProps) {
  const language = useLocale()
  const [index, setIndex] = useState(0)
  const one = news[index]
  return (
    <Overlay label={written(one, language).title ?? newsKinds[one.kind].label} onClose={onClose} closeOutside className={one.wholePicture ? 'sm:max-w-xl' : undefined}>
      <NewsInside news={news} index={index} onIndex={setIndex} onClose={onClose} />
    </Overlay>
  )
}

/** What stands in the box. The office shows it in its preview too. */
export function NewsInside({ news, index = 0, onIndex: setIndex = () => {}, onClose }: NewsBoxProps & { index?: number; onIndex?: (index: number) => void }) {
  const language = useLocale()
  const one = news[index]
  const { label, icon: Icon } = newsKinds[one.kind]
  const { title, text } = written(one, language)
  const about = (
    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <span className="pill bg-ironman-tint text-ironman-red-dark">{label}</span>
      {one.lastDay ? <span className="text-sm font-bold">{one.lastDay === today() ? 'Today only' : `Until ${dayText(one.lastDay, false)}`}</span> : null}
    </div>
  )

  return (
    <>
      {one.pictureId && one.wholePicture ? (
        <>
          {/* Nothing lies on the design, not even the button that closes the box */}
          <div className="flex flex-none items-center gap-3 py-3 pl-5 pr-3">
            {about}
            <CloseButton onClose={onClose} />
          </div>
          <WholePicture id={one.pictureId} alt={title ?? label} width={one.pictureWidth} height={one.pictureHeight} className="max-h-[min(60dvh,40rem)] flex-none" />
        </>
      ) : (
        <div className={cn('relative flex-none overflow-hidden', one.pictureId ? undefined : 'navy h-36')}>
          {one.pictureId ? (
            <WholePicture id={one.pictureId} className="h-[min(40dvh,20rem)]" />
          ) : (
            <>
              <Steam />
              <span className="absolute inset-0 m-auto grid h-20 w-20 place-items-center rounded-full bg-surface text-ironman-red">
                <Icon className="h-10 w-10" strokeWidth={1.75} aria-hidden />
              </span>
            </>
          )}
          <CloseButton onClose={onClose} className="absolute right-3 top-3" />
        </div>
      )}
      <div key={one.id} className="animate-appear space-y-3 overflow-y-auto overscroll-contain p-5 sm:p-6">
        {one.wholePicture ? null : (
          <>
            {about}
            <h2 className="text-2xl font-bold" translate="no">
              {title}
            </h2>
          </>
        )}
        {text ? (
          <p className="whitespace-pre-line text-muted" translate="no">
            {text}
          </p>
        ) : null}
        {one.couponCode ? <CouponCode key={one.couponCode} code={one.couponCode} /> : null}
        <div className="flex flex-wrap gap-3 pt-2 empty:hidden">
          {index > 0 ? (
            <button type="button" onClick={() => setIndex(index - 1)} className={`${plainButton} min-h-12 flex-[1_0_auto]`}>
              Back
            </button>
          ) : null}
          {index < news.length - 1 ? (
            <button type="button" onClick={() => setIndex(index + 1)} className={`${plainButton} min-h-12 flex-[1_0_auto]`}>
              Next
            </button>
          ) : null}
          {one.kind === 'notice' ? null : (
            <Link href="/customer/orders/new" onClick={onClose} className={`${mainButton} min-h-12 flex-[1_0_auto]`}>
              Book a pickup
            </Link>
          )}
        </div>
      </div>
    </>
  )
}

function CouponCode({ code }: { code: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-lg border-2 border-dashed border-ironman-red/40 py-2 pl-[min(1rem,5vw)] pr-2">
      <p>
        <span className="block text-sm text-muted">Coupon</span>
        <strong className="select-all break-all text-xl" translate="no">
          {code}
        </strong>
      </p>
      <CopyButton text={code} />
    </div>
  )
}
