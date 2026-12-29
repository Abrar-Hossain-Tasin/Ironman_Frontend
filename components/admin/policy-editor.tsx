'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useLocale } from 'next-intl'
import { OneLanguage, placesProblem, PlacesProblem } from '@/components/admin/both-languages'
import { OlderTexts } from '@/components/admin/older-texts'
import { PolicySections } from '@/components/layout/policy-text'
import { mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { dayOf, fullDay } from '@/lib/days'
import { forTheEditor, toKeep } from '@/lib/places'
import { policyPlaces, policyTitles, standardPolicies, standardSince, type PolicyName } from '@/lib/policies'
import { useAction } from '@/lib/use-action'
import type { TextsResponse, TextVersion } from '@/types/shop'

const LONGEST = 30_000
const names = Object.keys(policyTitles) as PolicyName[]

/** Terms, privacy and refunds. The text of the system stands in the field already, so nobody begins with an empty page. */
export function PolicyEditor() {
  const language = useLocale()
  const [all, setAll] = useState<TextsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<PolicyName | null>(null)

  const load = useCallback(
    () =>
      apiFetch<TextsResponse>('/admin/shop/texts?of=policy.').then(
        (next) => (setAll(next), setError(null)),
        (err) => setError(err instanceof Error ? err.message : 'The policies could not be loaded.')
      ),
    []
  )
  useEffect(() => {
    void load()
  }, [load])

  if (!all) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={4} />
  const ownOf = (name: PolicyName) => all.now.find((one) => one.key === `policy.${name}` && (one.english || one.bangla))
  if (open)
    return (
      <OnePolicy
        name={open}
        own={ownOf(open)}
        onSaved={() => {
          setOpen(null)
          void load()
        }}
        onBack={() => setOpen(null)}
      />
    )
  return (
    <div className="space-y-6">
      <div className="note-warn">
        <p>These texts are a promise to your customers. Please let a lawyer read them before you publish a new one.</p>
      </div>
      <ul className="card lines px-5 sm:px-6">
        {names.map((name) => {
          const own = ownOf(name)
          return (
            <li key={name} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="font-bold">{policyTitles[name]}</p>
                <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
                  <span>
                    Effective <span translate="no">{fullDay(own ? dayOf(own.at) : standardSince[name], language)}</span>
                  </span>
                  {own ? <Badge label="Your own text" tone="blue" /> : null}
                </p>
              </div>
              <button type="button" className={plainButton} aria-label={`Change ${policyTitles[name]}`} onClick={() => setOpen(name)}>
                Change
              </button>
            </li>
          )
        })}
      </ul>
      <OlderTexts texts={all.before} nameOf={(key) => policyTitles[key.replace('policy.', '') as PolicyName] ?? key} />
    </div>
  )
}

function OnePolicy({ name, own, onSaved, onBack }: { name: PolicyName; own?: TextVersion; onSaved: () => void; onBack: () => void }) {
  const language = useLocale()
  const standard = standardPolicies[name]
  const edit = (text: string) => forTheEditor(text, policyPlaces, language)
  const [tab, setTab] = useState<'bn' | 'en'>(language === 'bn' ? 'bn' : 'en')
  const [texts, setTexts] = useState({ bn: edit(own?.bangla ?? standard.bn), en: edit(own?.english ?? standard.en) })
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  const kept = { bn: toKeep(texts.bn, policyPlaces, language).trim(), en: toKeep(texts.en, policyPlaces, language).trim() }
  const problem = placesProblem(kept.bn, policyPlaces, false) ?? placesProblem(kept.en, policyPlaces, false) ?? (kept.bn && kept.en ? null : 'Please write the text in both languages.')
  const isStandard = kept.bn === standard.bn && kept.en === standard.en
  const isSame = own ? kept.bn === own.bangla && kept.en === own.english : isStandard

  function save(event: FormEvent) {
    event.preventDefault()
    if (problem) return
    void run(async () => {
      // Exactly the text of the system is kept as "no own text", so later versions of it count again
      const body = { key: `policy.${name}`, english: isStandard ? null : kept.en, bangla: isStandard ? null : kept.bn, reason: reason.trim() }
      await apiFetch('/admin/shop/texts', { method: 'PUT', body })
      onSaved()
    }, 'Saved. Customers read the new text from now on')
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <section className="card space-y-4 p-5 sm:p-6" aria-label={policyTitles[name]}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="heading">{policyTitles[name]}</h2>
          <button type="button" className={plainButton} onClick={onBack}>
            Back to the list
          </button>
        </div>
        <p className="text-sm text-muted">A line that begins with ## is a heading. Every other line is a paragraph. What stands in {'{ }'} the page fills in from the settings.</p>
        <div className="flex flex-wrap gap-2">
          {(['bn', 'en'] as const).map((one) => (
            <button key={one} type="button" aria-pressed={tab === one} className="btn-plain" onClick={() => setTab(one)}>
              {one === 'bn' ? 'Bangla text' : 'English text'}
            </button>
          ))}
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <OneLanguage key={tab} label={tab === 'bn' ? 'Text in Bangla' : 'Text in English'} isBangla={tab === 'bn'} rows={22} max={LONGEST} places={policyPlaces} value={texts[tab]} onChange={(text) => setTexts({ ...texts, [tab]: text })} />
          <div>
            <p className="label">Preview</p>
            <div className="well mt-1 max-h-[36rem] space-y-6 overflow-y-auto p-5" lang={tab}>
              <PolicySections text={kept[tab]} />
            </div>
          </div>
        </div>
        <PlacesProblem text={problem} />
        {own || !isStandard ? (
          <button type="button" className="btn-text" onClick={() => setTexts({ bn: edit(standard.bn), en: edit(standard.en) })}>
            Put the text of the system back in
          </button>
        ) : null}
      </section>
      <section className="card p-5 sm:p-6" aria-label="Save">
        <ReasonField value={reason} onChange={setReason} often={['A lawyer has checked it', 'Our rules have changed', 'Better words']} />
        <button type="submit" className={`${mainButton} mt-4`} disabled={busy || isSame || Boolean(problem)}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </section>
    </form>
  )
}
