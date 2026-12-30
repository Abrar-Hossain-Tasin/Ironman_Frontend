'use client'

import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Eye, ImagePlus, Lightbulb } from 'lucide-react'
import { NewsPreview, SlidePreview } from '@/components/admin/office-preview'
import { HeroDrawing } from '@/components/public/drawings'
import { HeroWords } from '@/components/public/hero'
import { newsKinds } from '@/components/public/news'
import { Choice } from '@/components/ui/choice'
import { DateInput } from '@/components/ui/date-input'
import { Dialog, Field, inputStyle, labelStyle, plainButton } from '@/components/ui/form'
import { Switch } from '@/components/ui/switch'
import { apiFetch } from '@/lib/api'
import { today } from '@/lib/days'
import { pictureUrl } from '@/lib/landing'
import { smaller } from '@/lib/photo'
import { useAction } from '@/lib/use-action'
import { cn } from '@/lib/utils'
import type { Announcement, Drawing, HeroSlide, NewsKind, OfficeAnnouncement, OfficeLanding, OfficeSlide } from '@/types'

/** Letters in a picture get dirty edges with less. The backend makes the file smaller once more. */
const QUALITY = 0.92
const drawings: [Drawing, string][] = [['iron', 'Iron'], ['van', 'Van'], ['machine', 'Washing machine']]
const kinds = (Object.keys(newsKinds) as NewsKind[]).map((kind): [NewsKind, string] => [kind, newsKinds[kind].label])

const looks: ['words' | 'design', string][] = [['words', 'Text and picture'], ['design', 'My own design']]

/** So that the shop, or the one who makes its poster, knows what fits before it is made. The sizes follow OwnPicture in hero.tsx. */
const heroTips = {
  words: [
    'Your picture stands beside the words and buttons, in a white frame.',
    'Best size: 1200 × 900 pixels, a little wider than high.',
    'The edges can be cropped, on phones and computers differently. Keep what matters inside the dashed line.',
    'Use a photo without text. For a poster with text, choose “My own design”.'
  ],
  design: [
    'Best size: 1200 × 900 pixels, a little wider than high.',
    'The whole design is shown, nothing is cropped.',
    'Use big letters and few words. Most people see it on a phone.',
    'The booking button is already beside it, so the design needs none.'
  ]
}

const typed = (text: string) => text.trim() || null
const save = (path: string, id: string | undefined, body: Record<string, unknown>) =>
  apiFetch<OfficeLanding>(id ? `/admin/landing/${path}/${id}` : `/admin/landing/${path}`, { method: id ? 'PUT' : 'POST', body })

/** An announcement as the customers see it. */
export function newsOf(one: Omit<OfficeAnnouncement, 'state' | 'changedBy'>, coupons: OfficeLanding['coupons']): Announcement {
  return { ...one, pictureWidth: null, pictureHeight: null, couponCode: coupons.find((coupon) => coupon.id === one.couponId)?.code ?? null }
}

type FormProps = { all: OfficeLanding; onSaved: (all: OfficeLanding) => void; onClose: () => void }

export function AnnouncementForm({ news, all, onSaved, onClose }: FormProps & { news: OfficeAnnouncement | null }) {
  const { coupons } = all
  const [draft, setDraft] = useState({
    kind: news?.kind ?? ('notice' as NewsKind),
    titleBn: news?.titleBn ?? '',
    textBn: news?.textBn ?? '',
    title: news?.title ?? '',
    text: news?.text ?? '',
    pictureId: news?.pictureId ?? null,
    wholePicture: news?.wholePicture ?? false,
    couponId: news?.couponId ?? '',
    firstDay: news?.firstDay ?? today(),
    lastDay: news?.lastDay ?? '',
    opens: news?.opens ?? true,
    onPage: news?.onPage ?? true,
    active: news?.active ?? true
  })
  const [isShown, setIsShown] = useState(false)
  const { busy, run } = useAction()
  const field = fieldsOf(draft, setDraft)
  const isDesign = draft.wholePicture
  const body = {
    ...draft,
    titleBn: typed(draft.titleBn),
    textBn: typed(draft.textBn),
    title: typed(draft.title),
    text: typed(draft.text),
    couponId: draft.couponId || null,
    lastDay: draft.lastDay || null,
    onPage: isDesign && draft.onPage
  }
  const preview = newsOf({ ...body, id: news?.id ?? 'draft', changedAt: '' }, coupons)

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    void run(async () => onSaved(await save('announcements', news?.id, body)), 'Saved')
  }

  return (
    <>
      <Dialog title={news ? 'Edit announcement' : 'New announcement'} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={onSubmit} onClose={onClose}>
        <Choice label="Announcement type" options={kinds} chosen={[draft.kind]} onChoose={(kind) => setDraft({ ...draft, kind })} />
        <LookChoice isDesign={isDesign} onChange={(wholePicture) => setDraft({ ...draft, wholePicture })} />
        {isDesign ? <DesignField pictureId={draft.pictureId} onChange={(pictureId) => setDraft({ ...draft, pictureId })} /> : null}
        <Field label={isDesign ? 'Title in Bangla (optional)' : 'Title in Bangla'}>
          <input {...field('titleBn')} required={!isDesign} maxLength={80} lang="bn" />
        </Field>
        {isDesign ? <p className="!mt-1 text-sm text-muted">It stands in the bar at the top, and it is read out to people who cannot see the picture.</p> : null}
        <Field label="Text in Bangla (optional)">
          <textarea {...field('textBn')} rows={3} maxLength={500} lang="bn" />
        </Field>
        <InEnglish isFilled={Boolean(draft.title || draft.text)}>
          <Field label="Title in English">
            <input {...field('title')} maxLength={80} />
          </Field>
          <Field label="Text in English">
            <textarea {...field('text')} rows={3} maxLength={500} />
          </Field>
        </InEnglish>
        {isDesign ? null : <PictureField label="Picture (optional)" hint="The full picture is shown." pictureId={draft.pictureId} onChange={(pictureId) => setDraft({ ...draft, pictureId })} />}
        <Field label="Coupon (optional)">
          <select {...field('couponId')}>
            <option value="">No coupon</option>
            {/* The one that was chosen before stays, also if it cannot be used at the moment */}
            {news?.couponId && !coupons.some((coupon) => coupon.id === news.couponId) ? <option value={news.couponId}>Previous coupon, no longer shown</option> : null}
            {coupons.map((coupon) => (
              <option key={coupon.id} value={coupon.id} translate="no">
                {coupon.description ? `${coupon.code} – ${coupon.description}` : coupon.code}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First day">
            <DateInput {...field('firstDay')} className="mt-1.5" required />
          </Field>
          <Field label="Last day (optional)">
            <DateInput {...field('lastDay')} className="mt-1.5" min={draft.firstDay} />
          </Field>
        </div>
        <Switch label="Opens automatically" on={draft.opens} onChange={(opens) => setDraft({ ...draft, opens })}>
          {draft.opens ? 'Opens when someone arrives on the website, once per visit.' : 'Shown only as a bar at the top of the page.'}
        </Switch>
        {isDesign ? (
          <Switch label="Also on the landing page" on={draft.onPage} onChange={(onPage) => setDraft({ ...draft, onPage })}>
            {draft.onPage ? 'Your design stands there as a big banner. A click opens the announcement.' : 'There is no banner on the page.'}
          </Switch>
        ) : null}
        <Switch label={draft.active ? 'On' : 'Off'} on={draft.active} onChange={(active) => setDraft({ ...draft, active })} />
        <PreviewButton disabled={isDesign ? !draft.pictureId : !body.titleBn} onClick={() => setIsShown(true)} />
      </Dialog>
      {isShown ? <NewsPreview news={preview} dates={body} all={all} isDraft onClose={() => setIsShown(false)} /> : null}
    </>
  )
}

export function SlideForm({ slide, all, onSaved, onClose }: FormProps & { slide: OfficeSlide | null }) {
  const [isShown, setIsShown] = useState(false)
  const [draft, setDraft] = useState({
    titleBn: slide?.titleBn ?? '',
    titleEndBn: slide?.titleEndBn ?? '',
    textBn: slide?.textBn ?? '',
    title: slide?.title ?? '',
    titleEnd: slide?.titleEnd ?? '',
    text: slide?.text ?? '',
    drawing: slide?.drawing ?? ('iron' as Drawing),
    pictureId: slide?.pictureId ?? null,
    wholePicture: slide?.wholePicture ?? false,
    active: slide?.active ?? true
  })
  const { busy, run } = useAction()
  const field = fieldsOf(draft, setDraft)
  const isDesign = draft.wholePicture
  const hasMoreWords = [draft.titleEndBn, draft.textBn, draft.title, draft.titleEnd, draft.text].some(typed)
  const body: Omit<HeroSlide, 'id'> & { active: boolean } = {
    ...draft,
    titleBn: typed(draft.titleBn),
    titleEndBn: typed(draft.titleEndBn),
    textBn: typed(draft.textBn),
    title: typed(draft.title),
    titleEnd: typed(draft.titleEnd),
    text: typed(draft.text)
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    void run(async () => onSaved(await save('slides', slide?.id, body)), 'Saved')
  }

  return (
    <>
      <Dialog title={slide ? 'Edit slide' : 'New slide'} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={onSubmit} onClose={onClose}>
        <LookChoice isDesign={isDesign} onChange={(wholePicture) => setDraft({ ...draft, wholePicture })} />
        <HeroTips isDesign={isDesign} />
        {isDesign ? <PictureField label="Your design" pictureId={draft.pictureId} onChange={(pictureId) => setDraft({ ...draft, pictureId })} /> : null}
        {body.titleBn ? (
          <div className="navy rounded-lg p-4" aria-live="polite">
            <HeroWords slide={{ ...body, id: 'draft' }} size="small" />
          </div>
        ) : null}
        <Field label={isDesign ? 'Title in Bangla (optional)' : 'Title in Bangla'}>
          <input {...field('titleBn')} required={!isDesign || hasMoreWords} maxLength={60} lang="bn" />
        </Field>
        {isDesign ? <p className="!mt-1 text-sm text-muted">If left empty, the usual words of the shop stand beside your design.</p> : null}
        <Field label="End of the title, shown in a red block (optional)">
          <input {...field('titleEndBn')} maxLength={40} lang="bn" />
        </Field>
        <Field label="Text in Bangla (optional)">
          <textarea {...field('textBn')} rows={2} maxLength={200} lang="bn" />
        </Field>
        <InEnglish isFilled={Boolean(draft.title || draft.text)}>
          <Field label="Title in English">
            <input {...field('title')} maxLength={60} />
          </Field>
          <Field label="End of the title, shown in a red block (optional)">
            <input {...field('titleEnd')} maxLength={40} />
          </Field>
          <Field label="Text in English">
            <textarea {...field('text')} rows={2} maxLength={200} />
          </Field>
        </InEnglish>
        {isDesign ? null : (
          <>
            <div role="group" aria-label="Picture">
              <p className={labelStyle}>Picture</p>
              <div className="mt-2 grid grid-cols-3 gap-3">
                {drawings.map(([drawing, name]) => (
                  <button key={drawing} type="button" aria-pressed={!draft.pictureId && draft.drawing === drawing} onClick={() => setDraft({ ...draft, drawing, pictureId: null })} className="option grid justify-items-center gap-1 p-2 text-sm font-bold">
                    <HeroDrawing drawing={drawing} className="h-14" />
                    {name}
                  </button>
                ))}
              </div>
            </div>
            <PictureField label="Or upload your own picture" pictureId={draft.pictureId} onChange={(pictureId) => setDraft({ ...draft, pictureId })} />
          </>
        )}
        <Switch label={draft.active ? 'On' : 'Off'} on={draft.active} onChange={(active) => setDraft({ ...draft, active })} />
        <PreviewButton disabled={isDesign ? !draft.pictureId : !body.titleBn} onClick={() => setIsShown(true)} />
      </Dialog>
      {isShown ? <SlidePreview slide={{ ...body, id: slide?.id ?? 'draft' }} all={all} isDraft onClose={() => setIsShown(false)} /> : null}
    </>
  )
}

function PreviewButton({ disabled, onClick }: { disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`${plainButton} w-full`}>
      <Eye className="h-4 w-4" aria-hidden />
      Preview
    </button>
  )
}

/** What a field for one text of the draft needs. */
function fieldsOf<T extends Record<string, unknown>>(draft: T, setDraft: (draft: T) => void) {
  return (name: keyof T) => ({
    className: inputStyle,
    value: draft[name] as string,
    onChange: (event: { target: { value: string } }) => setDraft({ ...draft, [name]: event.target.value })
  })
}

function InEnglish({ isFilled, children }: { isFilled: boolean; children: ReactNode }) {
  return (
    <details className="well px-4 py-1" open={isFilled}>
      <summary className="flex min-h-11 cursor-pointer items-center font-bold">In English (optional)</summary>
      <div className="space-y-4 pb-4">
        <p className="text-sm text-muted">If left empty, English readers will see the Bangla text.</p>
        {children}
      </div>
    </details>
  )
}

/** Words that the shop writes here, or a picture that somebody has designed for it. */
function LookChoice({ isDesign, onChange }: { isDesign: boolean; onChange: (isDesign: boolean) => void }) {
  return <Choice label="How it looks" options={looks} chosen={[isDesign ? 'design' : 'words']} onChoose={(look) => onChange(look === 'design')} />
}

function HeroTips({ isDesign }: { isDesign: boolean }) {
  return (
    <section className="well p-4" aria-label="Tips for your hero picture">
      <p className="flex items-center gap-2 font-bold">
        <Lightbulb className="h-5 w-5 flex-none text-ironman-red" aria-hidden />
        {isDesign ? 'Tips for your poster' : 'Tips for your own picture'}
      </p>
      <div className="mt-3 space-y-3">
        <div className="mx-auto w-44 text-center text-xs" aria-hidden>
          <div className="grid aspect-[4/3] place-items-center rounded-lg border-2 border-edge bg-surface">
            <span className={cn('grid place-items-center p-1 font-bold', !isDesign && 'h-1/2 w-2/3 rounded border-2 border-dashed border-ironman-red')}>{isDesign ? 'All of it is shown' : 'Important part here'}</span>
          </div>
          <p className="mt-1 text-muted" translate="no">
            1200 × 900
          </p>
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          {heroTips[isDesign ? 'design' : 'words'].map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

type DesignFieldProps = Pick<PictureFieldProps, 'pictureId' | 'onChange'>

function DesignField(props: DesignFieldProps) {
  return <PictureField label="Your design" hint="Nothing of it is cut off. It fits best a little wider than high, for example 1200 × 900 points. Use big letters, most people look at it on a phone." {...props} />
}

type PictureFieldProps = { label: string; hint?: string; pictureId: string | null; onChange: (id: string | null) => void }

function PictureField({ label, hint, pictureId, onChange }: PictureFieldProps) {
  const input = useRef<HTMLInputElement>(null)
  const { busy, run } = useAction()

  function send(file: File | undefined) {
    if (!file) return
    void run(async () => {
      const body = new FormData()
      body.append('file', await smaller(file, QUALITY), 'picture.jpg')
      onChange((await apiFetch<{ id: string }>('/admin/landing/pictures', { method: 'POST', body })).id)
    })
  }

  return (
    <div role="group" aria-label={label}>
      <p className={labelStyle}>{label}</p>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label={label}
        onChange={(event) => {
          send(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- it comes from the backend, small already */}
      {pictureId ? <img src={pictureUrl(pictureId)} alt="" className="mt-2 max-h-48 rounded-lg border border-line" /> : null}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className={plainButton}>
          <ImagePlus className="h-5 w-5" aria-hidden />
          {busy ? 'Sending…' : pictureId ? 'Another picture' : 'Choose a picture'}
        </button>
        {pictureId ? (
          <button type="button" onClick={() => onChange(null)} className="btn-text">
            Remove picture
          </button>
        ) : null}
      </div>
      {hint ? <p className="mt-1 text-sm text-muted">{hint}</p> : null}
    </div>
  )
}
