'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useLocale } from 'next-intl'
import { OneLanguage } from '@/components/admin/both-languages'
import { OlderTexts } from '@/components/admin/older-texts'
import { Dialog, plainButton, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { Switch } from '@/components/ui/switch'
import { apiFetch, endpoints } from '@/lib/api'
import { inLanguage, learnShop } from '@/lib/shop'
import { partName, siteParts, siteTexts, type SiteTextKey } from '@/lib/site-texts'
import { useAction } from '@/lib/use-action'
import { say } from '@/lib/words/words'
import type { ShopFace, TextsResponse, TextVersion } from '@/types/shop'

type Part = (typeof siteParts)[number]['parts'][number]

const kept = (key: string) => `site.${key}`

/** Every other page of this browser shows the new text at once too. */
const tellThePages = () => apiFetch<ShopFace>(endpoints.shop).then(learnShop, () => {})

/** The texts of the website, in the order in which a visitor meets them. */
export function SiteTextEditor() {
  const language = useLocale()
  const [all, setAll] = useState<TextsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<Part | null>(null)
  const [hiding, setHiding] = useState<{ part: Part; on: boolean } | null>(null)

  const load = useCallback(
    () =>
      apiFetch<TextsResponse>('/admin/shop/texts?of=site.').then(
        (next) => (setAll(next), setError(null)),
        (err) => setError(err instanceof Error ? err.message : 'The texts could not be loaded.')
      ),
    []
  )
  useEffect(() => {
    void load()
  }, [load])

  if (!all) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={8} />
  const now = new Map(all.now.map((one) => [one.key, one]))
  const isShown = (part: Part) => !part.hide || now.get(kept(part.hide))?.shown !== false
  const isOwn = (part: Part) => part.keys.some((key) => now.get(kept(key))?.english || now.get(kept(key))?.bangla)
  const wordsOf = (key: SiteTextKey) => (language === 'bn' ? now.get(kept(key))?.bangla : now.get(kept(key))?.english) || say(siteTexts[key], language)
  const saved = () => {
    setOpen(null)
    setHiding(null)
    void load()
    void tellThePages()
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted">
        The slides, the news and the offers at the top have a page of their own: “Landing page”.
      </p>
      {siteParts.map(({ title, says, parts }) => (
        <section key={title} className="card p-5 sm:p-6" aria-label={title}>
          <h2 className="heading">{title}</h2>
          <p className="mt-1 text-sm text-muted">{says}</p>
          <ul className="lines mt-3">
            {parts.map((part) => (
              <li key={part.name} className="space-y-2 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 basis-64">
                    <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
                      {part.name}
                      {isOwn(part) ? <Badge label="Your own text" tone="blue" /> : null}
                    </p>
                    {part.keys.map((key, index) => (
                      <p key={key} translate="no" className={index === 0 ? 'font-bold' : 'text-sm text-muted'}>
                        {wordsOf(key)}
                      </p>
                    ))}
                  </div>
                  <button type="button" className={plainButton} aria-label={`Change: ${part.name}`} onClick={() => setOpen(part)}>
                    Change
                  </button>
                </div>
                {part.hide ? <Switch label="Show it on the website" name={`Show it on the website: ${part.name}`} on={isShown(part)} onChange={(on) => setHiding({ part, on })} /> : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <OlderTexts texts={all.before} nameOf={(key) => partName(key.replace(/^site\./, ''))} />
      {open ? <OnePart part={open} now={now} onSaved={saved} onClose={() => setOpen(null)} /> : null}
      {hiding ? <ShowBox {...hiding} onSaved={saved} onClose={() => setHiding(null)} /> : null}
    </div>
  )
}

type SavedProps = { onSaved: () => void; onClose: () => void }

function OnePart({ part, now, onSaved, onClose }: SavedProps & { part: Part; now: Map<string, TextVersion> }) {
  const before = (key: SiteTextKey) => ({ english: now.get(kept(key))?.english ?? '', bangla: now.get(kept(key))?.bangla ?? '' })
  const [draft, setDraft] = useState(() => Object.fromEntries(part.keys.map((key) => [key, before(key)])))
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()
  const changed = part.keys.filter((key) => draft[key].english.trim() !== before(key).english || draft[key].bangla.trim() !== before(key).bangla)

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      for (const key of changed) await apiFetch('/admin/shop/texts', { method: 'PUT', body: { key: kept(key), ...draft[key], shown: true, reason: reason.trim() } })
      onSaved()
    }, 'Saved. The website shows it now')
  }

  return (
    <Dialog title={part.name} save={busy ? 'Saving…' : 'Save'} busy={busy || !changed.length} wide onSubmit={save} onClose={onClose}>
      <p className="text-sm text-muted">Empty a field to get the text of the system back. It stands there in grey.</p>
      {part.keys.map((key, index) => {
        const isHeading = part.keys.length > 1 && index === 0
        return (
          <div key={key} className="grid gap-4 sm:grid-cols-2">
            <OneLanguage label={isHeading ? 'Heading in Bangla' : 'Text in Bangla'} isBangla standard={say(siteTexts[key], 'bn')} value={draft[key].bangla} onChange={(bangla) => setDraft({ ...draft, [key]: { ...draft[key], bangla } })} />
            <OneLanguage label={isHeading ? 'Heading in English' : 'Text in English'} standard={siteTexts[key]} value={draft[key].english} onChange={(english) => setDraft({ ...draft, [key]: { ...draft[key], english } })} />
            {inLanguage('en', draft[key].english, draft[key].bangla) && !(draft[key].english.trim() && draft[key].bangla.trim()) ? (
              <p className="note-warn text-sm sm:col-span-2">Only one language has your own text. Visitors with the other one still read the text of the system.</p>
            ) : null}
          </div>
        )
      })}
      <ReasonField value={reason} onChange={setReason} often={['Better words', 'Something has changed', 'Mistake corrected']} />
    </Dialog>
  )
}

function ShowBox({ part, on, onSaved, onClose }: SavedProps & { part: Part; on: boolean }) {
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch('/admin/shop/texts', { method: 'PUT', body: { key: kept(part.hide!), english: null, bangla: null, shown: on, reason: reason.trim() } })
      onSaved()
    }, 'Saved. The website shows it now')
  }

  return (
    <Dialog title={part.name} save={busy ? 'Saving…' : on ? 'Show it' : 'Hide it'} busy={busy} onSubmit={save} onClose={onClose}>
      <p>{on ? 'Visitors see it again.' : 'Visitors do not see it any more. Your text stays, and you can show it again at any time.'}</p>
      <ReasonField value={reason} onChange={setReason} often={['We do not offer it now', 'We offer it again']} />
    </Dialog>
  )
}
