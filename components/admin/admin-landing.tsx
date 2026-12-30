'use client'

import { useCallback, useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ExternalLink, Eye, Pencil, Plus } from 'lucide-react'
import { AnnouncementForm, newsOf, SlideForm } from '@/components/admin/landing-forms'
import { NewsPreview, SlidePreview } from '@/components/admin/office-preview'
import { useShopNumbers } from '@/components/layout/shop-facts'
import { HeroDrawing } from '@/components/public/drawings'
import { newsKinds } from '@/components/public/news'
import { mainButton, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { Switch } from '@/components/ui/switch'
import { apiFetch } from '@/lib/api'
import { dayText, momentText } from '@/lib/days'
import { pictureUrl } from '@/lib/landing'
import type { Tone } from '@/lib/orders'
import { isApp } from '@/lib/phone'
import { useAction } from '@/lib/use-action'
import { cn } from '@/lib/utils'
import type { OfficeAnnouncement, OfficeLanding, OfficeSlide } from '@/types'

const card = 'card p-5 sm:p-6'
const states: Record<OfficeAnnouncement['state'], { label: string; tone: Tone }> = {
  running: { label: 'Live now', tone: 'green' },
  coming: { label: 'Scheduled', tone: 'blue' },
  off: { label: 'Switched off', tone: 'gray' },
  over: { label: 'Ended', tone: 'gray' }
}

/** What stands at the top of the landing page, and what opens as soon as somebody comes to the website. */
export function AdminLanding() {
  const numbers = useShopNumbers()
  /** In the app "/" is the app itself. */
  const website = isApp ? numbers?.website : '/'
  const [all, setAll] = useState<OfficeLanding | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [news, setNews] = useState<OfficeAnnouncement | 'new' | null>(null)
  const [slide, setSlide] = useState<OfficeSlide | 'new' | null>(null)
  const [preview, setPreview] = useState<OfficeAnnouncement | null>(null)
  const [slidePreview, setSlidePreview] = useState<OfficeSlide | null>(null)
  const [showsOld, setShowsOld] = useState(false)
  const { busy, run } = useAction()

  const load = useCallback(async () => {
    try {
      setAll(await apiFetch<OfficeLanding>('/admin/landing'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The landing page could not be loaded.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  if (!all) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={6} />

  /** One tap, and it counts. The answer is always the whole page. */
  const put = (path: string, body: Record<string, unknown>, done = 'Saved') => void run(async () => setAll(await apiFetch<OfficeLanding>(`/admin/landing/${path}`, { method: 'PUT', body })), done)
  const saveHero = (change: Partial<Pick<OfficeLanding, 'heroShown' | 'heroMoves' | 'slides'>>) => {
    const { heroShown, heroMoves, slides } = { ...all, ...change }
    put('hero', { shown: heroShown, moves: heroMoves, slides: slides.map((one) => one.id) })
  }

  function move(index: number, step: number) {
    const next = [...all!.slides]
    next.splice(index + step, 0, ...next.splice(index, 1))
    saveHero({ slides: next })
  }

  const old = all.announcements.filter((one) => one.state === 'over')
  const listed = showsOld ? all.announcements : all.announcements.filter((one) => one.state !== 'over')
  const first = all.slides.find((one) => one.active)

  return (
    <div className="space-y-6">
      <section className={card} aria-label="Announcements">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="heading">Notice, promotion and sale</h2>
          <button type="button" onClick={() => setNews('new')} className={mainButton}>
            <Plus className="h-5 w-5" aria-hidden />
            New announcement
          </button>
        </div>
        <p className="mt-2 text-sm text-muted">Shown to every website visitor, and to customers in the app.</p>
        <ul className="lines mt-3">
          {listed.map((one) => (
            <li key={one.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
              <div className="min-w-0 flex-1 basis-80">
                <p className="flex flex-wrap items-center gap-2">
                  <Badge {...states[one.state]} />
                  <span className="text-sm font-bold text-muted">{newsKinds[one.kind].label}</span>
                </p>
                <p className="mt-1.5 text-lg font-bold" translate={one.titleBn ? 'no' : undefined}>
                  {nameOf(one)}
                </p>
                <p className="text-sm text-muted">
                  <span>{one.lastDay ? `${dayText(one.firstDay, false)} – ${dayText(one.lastDay, false)}` : `from ${dayText(one.firstDay, false)}, until switched off`}</span>
                  {' · '}
                  <span>{one.opens ? 'Opens automatically' : 'Top bar only'}</span>
                  {one.onPage ? ' · ' : null}
                  {one.onPage ? <span>Also on the landing page</span> : null}
                </p>
                <Changed one={one} />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => setPreview(one)} aria-label={`Preview: ${nameOf(one)}`} className={plainButton}>
                  <Eye className="h-4 w-4" aria-hidden />
                  Preview
                </button>
                <button type="button" onClick={() => setNews(one)} aria-label={`Edit: ${nameOf(one)}`} className={plainButton}>
                  <Pencil className="h-4 w-4" aria-hidden />
                  Edit
                </button>
                {one.state === 'over' ? null : (
                  <OnOff of={one} disabled={busy} onChange={(active) => put(`announcements/${one.id}`, { ...one, active })} />
                )}
              </div>
            </li>
          ))}
        </ul>
        {listed.length ? null : <p className="font-bold">There are no active announcements.</p>}
        {old.length && !showsOld ? (
          <button type="button" onClick={() => setShowsOld(true)} className="btn-text">
            Show past announcements ({old.length})
          </button>
        ) : null}
      </section>

      <section className={card} aria-label="Hero section">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="heading">Hero section</h2>
          <button type="button" onClick={() => setSlide('new')} className={plainButton}>
            <Plus className="h-5 w-5" aria-hidden />
            New slide
          </button>
        </div>
        <div className="well mt-4 space-y-3 px-4 py-3">
          <Switch label="Show the hero section" on={all.heroShown} disabled={busy} onChange={(heroShown) => saveHero({ heroShown })}>
            {all.heroShown ? 'It is the first thing that visitors see on the landing page.' : 'The landing page begins with your banners and the services.'}
          </Switch>
          {all.heroShown ? (
            <Switch label="Moving slides" on={all.heroMoves} disabled={busy} onChange={(heroMoves) => saveHero({ heroMoves })}>
              {all.heroMoves ? 'The slides change every 7 seconds.' : 'Only the first active slide is shown.'}
            </Switch>
          ) : null}
        </div>
        <ul className="lines mt-2">
          {all.slides.map((one, index) => (
            <li key={one.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
              <div className={cn('flex min-w-0 flex-1 basis-80 items-center gap-4', !(all.heroShown && one.active && (all.heroMoves || one === first)) && 'opacity-60')}>
                <SlidePicture slide={one} />
                <div className="min-w-0">
                  <p className="font-bold" translate={one.titleBn ? 'no' : undefined}>
                    {nameOf(one)} <span className="text-ironman-red-dark">{one.titleEndBn}</span>
                  </p>
                  {!all.heroShown || all.heroMoves || one !== first ? null : <p className="text-sm font-bold text-good">Currently shown</p>}
                  <Changed one={one} />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" disabled={busy || index === 0} onClick={() => move(index, -1)} aria-label={`Move up: ${nameOf(one)}`} className="btn-round">
                  <ArrowUp className="h-5 w-5" aria-hidden />
                </button>
                <button type="button" disabled={busy || index === all.slides.length - 1} onClick={() => move(index, 1)} aria-label={`Move down: ${nameOf(one)}`} className="btn-round">
                  <ArrowDown className="h-5 w-5" aria-hidden />
                </button>
                <button type="button" onClick={() => setSlidePreview(one)} aria-label={`Preview: ${nameOf(one)}`} className={plainButton}>
                  <Eye className="h-4 w-4" aria-hidden />
                  Preview
                </button>
                <button type="button" onClick={() => setSlide(one)} aria-label={`Edit: ${nameOf(one)}`} className={plainButton}>
                  <Pencil className="h-4 w-4" aria-hidden />
                  Edit
                </button>
                <OnOff of={one} disabled={busy} onChange={(active) => put(`slides/${one.id}`, { ...one, active })} />
              </div>
            </li>
          ))}
        </ul>
        {website ? (
          <a href={website} target="_blank" rel="noreferrer" className="btn-text mt-2">
            <ExternalLink className="h-4 w-4" aria-hidden />
            Open the website
          </a>
        ) : null}
      </section>

      {news ? <AnnouncementForm news={news === 'new' ? null : news} all={all} onSaved={(next) => (setAll(next), setNews(null))} onClose={() => setNews(null)} /> : null}
      {slide ? <SlideForm slide={slide === 'new' ? null : slide} all={all} onSaved={(next) => (setAll(next), setSlide(null))} onClose={() => setSlide(null)} /> : null}
      {preview ? <NewsPreview news={newsOf(preview, all.coupons)} dates={preview} all={all} onClose={() => setPreview(null)} /> : null}
      {slidePreview ? <SlidePreview slide={slidePreview} all={all} onClose={() => setSlidePreview(null)} /> : null}
    </div>
  )
}

/** A design may have no title of its own. */
const nameOf = (one: { title: string | null; titleBn: string | null }) => one.titleBn ?? one.title ?? 'Own design'

function OnOff({ of, disabled, onChange }: { of: { title: string | null; titleBn: string | null; active: boolean }; disabled: boolean; onChange: (active: boolean) => void }) {
  return (
    <div className="min-w-28">
      <Switch label={of.active ? 'On' : 'Off'} name={of.active ? `On: ${nameOf(of)}` : `Off: ${nameOf(of)}`} on={of.active} disabled={disabled} onChange={onChange} />
    </div>
  )
}

function Changed({ one }: { one: { changedBy: string | null; changedAt: string } }) {
  return one.changedBy ? (
    <p className="text-sm text-muted">
      {momentText(one.changedAt)}, {one.changedBy}
    </p>
  ) : null
}

function SlidePicture({ slide }: { slide: OfficeSlide }) {
  return (
    <span className="grid h-16 w-20 flex-none place-items-center overflow-hidden rounded-lg border border-line bg-page">
      {slide.pictureId ? <img src={pictureUrl(slide.pictureId)} alt="" className={cn('h-full w-full', slide.wholePicture ? 'object-contain' : 'object-cover')} /> : <HeroDrawing drawing={slide.drawing} className="w-14" />}
    </span>
  )
}
