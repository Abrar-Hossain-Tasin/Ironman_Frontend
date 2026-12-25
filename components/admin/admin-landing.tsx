'use client'

import { useCallback, useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ExternalLink, Eye, Pencil, Plus } from 'lucide-react'
import { AnnouncementForm, newsOf, SlideForm } from '@/components/admin/landing-forms'
import { HeroDrawing } from '@/components/public/drawings'
import { NewsBox, newsKinds } from '@/components/public/news'
import { mainButton, plainButton } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { Switch } from '@/components/ui/switch'
import { apiFetch } from '@/lib/api'
import { dayText, momentText } from '@/lib/days'
import { pictureUrl } from '@/lib/landing'
import type { Tone } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { cn } from '@/lib/utils'
import type { OfficeAnnouncement, OfficeLanding, OfficeSlide } from '@/types'

const card = 'card p-5 sm:p-6'
const states: Record<OfficeAnnouncement['state'], { label: string; tone: Tone }> = {
  running: { label: 'Shown now', tone: 'green' },
  coming: { label: 'Comes later', tone: 'blue' },
  off: { label: 'Switched off', tone: 'gray' },
  over: { label: 'Over', tone: 'gray' }
}

/** What stands at the top of the landing page, and what opens as soon as somebody comes to the website. */
export function AdminLanding() {
  const [all, setAll] = useState<OfficeLanding | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [news, setNews] = useState<OfficeAnnouncement | 'new' | null>(null)
  const [slide, setSlide] = useState<OfficeSlide | 'new' | null>(null)
  const [preview, setPreview] = useState<OfficeAnnouncement | null>(null)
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

  if (!all) return error ? <p className="note-bad font-bold">{error}</p> : <TableSkeleton rows={6} />

  /** One tap, and it counts. The answer is always the whole page. */
  const put = (path: string, body: Record<string, unknown>, done = 'Saved') => void run(async () => setAll(await apiFetch<OfficeLanding>(`/admin/landing/${path}`, { method: 'PUT', body })), done)
  const saveHero = (moves: boolean, slides: OfficeSlide[]) => put('hero', { moves, slides: slides.map((one) => one.id) })

  function move(index: number, step: number) {
    const next = [...all!.slides]
    next.splice(index + step, 0, ...next.splice(index, 1))
    saveHero(all!.heroMoves, next)
  }

  const old = all.announcements.filter((one) => one.state === 'over')
  const listed = showsOld ? all.announcements : all.announcements.filter((one) => one.state !== 'over')
  const first = all.slides.find((one) => one.active)

  return (
    <div className="space-y-6">
      <section className={card} aria-label="News">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="heading">Notice, promotion and sale</h2>
          <button type="button" onClick={() => setNews('new')} className={mainButton}>
            <Plus className="h-5 w-5" aria-hidden />
            New announcement
          </button>
        </div>
        <p className="mt-2 text-sm text-muted">Everybody who comes to the website sees it, and customers see it in the app too.</p>
        <ul className="lines mt-3">
          {listed.map((one) => (
            <li key={one.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
              <div className="min-w-0 flex-1 basis-80">
                <p className="flex flex-wrap items-center gap-2">
                  <Badge {...states[one.state]} />
                  <span className="text-sm font-bold text-muted">{newsKinds[one.kind].label}</span>
                </p>
                <p className="mt-1.5 text-lg font-bold" translate="no">
                  {one.titleBn}
                </p>
                <p className="text-sm text-muted">
                  <span>{one.lastDay ? `${dayText(one.firstDay, false)} – ${dayText(one.lastDay, false)}` : `from ${dayText(one.firstDay, false)}, until you switch it off`}</span>
                  {' · '}
                  <span>{one.opens ? 'Opens by itself' : 'Only the line at the top'}</span>
                </p>
                <Changed one={one} />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => setPreview(one)} className={plainButton}>
                  <Eye className="h-4 w-4" aria-hidden />
                  See it
                </button>
                <button type="button" onClick={() => setNews(one)} aria-label={`Edit: ${one.titleBn}`} className={plainButton}>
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
        {listed.length ? null : <p className="font-bold">Nothing is announced at the moment.</p>}
        {old.length && !showsOld ? (
          <button type="button" onClick={() => setShowsOld(true)} className="btn-text">
            Show the old ones ({old.length})
          </button>
        ) : null}
      </section>

      <section className={card} aria-label="Top of the page">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="heading">Top of the page</h2>
          <button type="button" onClick={() => setSlide('new')} className={plainButton}>
            <Plus className="h-5 w-5" aria-hidden />
            New slide
          </button>
        </div>
        <div className="well mt-4 px-4 py-3">
          <Switch label="Moving slides" on={all.heroMoves} disabled={busy} onChange={(moves) => saveHero(moves, all.slides)}>
            {all.heroMoves ? 'One slide after the other, every 7 seconds.' : 'The page stands still and shows only the first slide that is on.'}
          </Switch>
        </div>
        <ul className="lines mt-2">
          {all.slides.map((one, index) => (
            <li key={one.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
              <div className={cn('flex min-w-0 flex-1 basis-80 items-center gap-4', !(one.active && (all.heroMoves || one === first)) && 'opacity-60')}>
                <SlidePicture slide={one} />
                <div className="min-w-0">
                  <p className="font-bold" translate="no">
                    {one.titleBn} <span className="text-ironman-red-dark">{one.titleEndBn}</span>
                  </p>
                  {all.heroMoves || one !== first ? null : <p className="text-sm font-bold text-good">This one is shown</p>}
                  <Changed one={one} />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" disabled={busy || index === 0} onClick={() => move(index, -1)} aria-label={`Move up: ${one.titleBn}`} className="btn-round">
                  <ArrowUp className="h-5 w-5" aria-hidden />
                </button>
                <button type="button" disabled={busy || index === all.slides.length - 1} onClick={() => move(index, 1)} aria-label={`Move down: ${one.titleBn}`} className="btn-round">
                  <ArrowDown className="h-5 w-5" aria-hidden />
                </button>
                <button type="button" onClick={() => setSlide(one)} aria-label={`Edit: ${one.titleBn}`} className={plainButton}>
                  <Pencil className="h-4 w-4" aria-hidden />
                  Edit
                </button>
                <OnOff of={one} disabled={busy} onChange={(active) => put(`slides/${one.id}`, { ...one, active })} />
              </div>
            </li>
          ))}
        </ul>
        <a href="/" target="_blank" className="btn-text mt-2">
          <ExternalLink className="h-4 w-4" aria-hidden />
          Open the website
        </a>
      </section>

      {news ? <AnnouncementForm news={news === 'new' ? null : news} coupons={all.coupons} onSaved={(next) => (setAll(next), setNews(null))} onClose={() => setNews(null)} /> : null}
      {slide ? <SlideForm slide={slide === 'new' ? null : slide} onSaved={(next) => (setAll(next), setSlide(null))} onClose={() => setSlide(null)} /> : null}
      {preview ? <NewsBox news={[newsOf(preview, all.coupons)]} onClose={() => setPreview(null)} /> : null}
    </div>
  )
}

function OnOff({ of, disabled, onChange }: { of: { titleBn: string; active: boolean }; disabled: boolean; onChange: (active: boolean) => void }) {
  return (
    <div className="min-w-28">
      <Switch label={of.active ? 'On' : 'Off'} name={of.active ? `On: ${of.titleBn}` : `Off: ${of.titleBn}`} on={of.active} disabled={disabled} onChange={onChange} />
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
    <span className="grid h-16 w-20 flex-none place-items-center overflow-hidden rounded-2xl shadow-out-sm">
      {slide.pictureId ? <img src={pictureUrl(slide.pictureId)} alt="" className="h-full w-full object-cover" /> : <HeroDrawing drawing={slide.drawing} className="w-14 [filter:drop-shadow(1px_2px_2px_#9aa5c8)]" />}
    </span>
  )
}
