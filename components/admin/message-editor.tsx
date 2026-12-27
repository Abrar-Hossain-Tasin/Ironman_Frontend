'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useLocale } from 'next-intl'
import { ChevronRight } from 'lucide-react'
import { OneLanguage, placesProblem, PlacesProblem } from '@/components/admin/both-languages'
import { Dialog, Field, inputStyle, plainButton, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { forTheEditor, toKeep, type Place } from '@/lib/places'
import { inLanguage } from '@/lib/shop'
import { useAction } from '@/lib/use-action'
import { say } from '@/lib/words/words'
import type { MessageLine, MessagesResponse } from '@/types/shop'

/** One SMS holds so many letters. A longer one costs twice. Bangla letters need more room. */
const ONE_SMS = { en: 160, bn: 70 }

const placesOf = (line: MessageLine): Place[] => line.places.map((name, index) => ({ kept: String(index), name }))

/** What the shop writes to a customer, by its occasion. The same words go into the app, the e-mail and the SMS. */
export function MessageEditor() {
  const language = useLocale()
  const [all, setAll] = useState<MessagesResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<{ line: MessageLine; sms: boolean } | null>(null)

  const load = useCallback(
    () =>
      apiFetch<MessagesResponse>('/admin/shop/messages').then(
        (next) => (setAll(next), setError(null)),
        (err) => setError(err instanceof Error ? err.message : 'The messages could not be loaded.')
      ),
    []
  )
  useEffect(() => {
    void load()
  }, [load])

  if (!all) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={8} />
  const wordsOf = (line: MessageLine) => forTheEditor((language === 'bn' ? (line.ownBn ?? line.standardBn) : (line.own ?? line.standard)) || line.standard, placesOf(line), language)
  const wanted = search.trim().toLowerCase()
  const shown = all.occasions.filter((one) => !wanted || [one.name, say(one.name, language), ...one.lines.map(wordsOf)].some((words) => words.toLowerCase().includes(wanted)))
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">What stands in {'{ }'} the system writes in. The messages with a code for signing in cannot be changed, for safety.</p>
      <Field label="Search in the messages" className="max-w-md">
        <input type="search" className={inputStyle} value={search} onChange={(event) => setSearch(event.target.value)} />
      </Field>
      <div className="card lines">
        {shown.map((occasion) => (
          <details key={occasion.name} open={Boolean(wanted) || undefined} className="group px-5 sm:px-6">
            <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 py-3 font-bold [&::-webkit-details-marker]:hidden">
              <ChevronRight className="h-5 w-5 flex-none transition-transform group-open:rotate-90" aria-hidden />
              <span className="flex-1">{occasion.name}</span>
              {occasion.sms ? <Badge label="Also by SMS" tone="yellow" /> : null}
              {occasion.lines.some((line) => line.own || line.ownBn) ? <Badge label="Your own text" tone="blue" /> : null}
            </summary>
            <ul className="lines pb-3">
              {occasion.lines.map((line) => (
                <li key={line.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <p className={line.title ? 'min-w-0 flex-1 basis-60 font-bold' : 'min-w-0 flex-1 basis-60'} translate="no">
                    {wordsOf(line)}
                  </p>
                  <button type="button" className={plainButton} aria-label={`Change: ${line.standard}`} onClick={() => setOpen({ line, sms: occasion.sms })}>
                    Change
                  </button>
                </li>
              ))}
            </ul>
          </details>
        ))}
        {shown.length === 0 ? <p className="p-5">Nothing found.</p> : null}
      </div>
      {open ? (
        <OneLine
          {...open}
          onSaved={() => {
            setOpen(null)
            void load()
          }}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </div>
  )
}

function OneLine({ line, sms, onSaved, onClose }: { line: MessageLine; sms: boolean; onSaved: () => void; onClose: () => void }) {
  const language = useLocale()
  const places = placesOf(line)
  const [bangla, setBangla] = useState(forTheEditor(line.ownBn ?? line.standardBn, places, language))
  const [english, setEnglish] = useState(forTheEditor(line.own ?? line.standard, places, language))
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  // The text of the system is not kept as an own one. An empty field means the same
  const own = (typed: string, standard: string) => {
    const kept = toKeep(typed, places, language).trim()
    return kept === standard ? '' : kept
  }
  const next = { bangla: own(bangla, line.standardBn), english: own(english, line.standard) }
  // A sentence without the amount or the number is allowed to nobody: the customer would ask for it
  const needed = (standard: string) => places.filter((place) => standard.includes(`{${place.kept}}`))
  const problem = placesProblem(next.bangla, needed(line.standardBn), true) ?? placesProblem(next.english, needed(line.standard), true)
  const isSame = next.bangla === (line.ownBn ?? '') && next.english === (line.own ?? '')
  const isLong = sms && (bangla.length > ONE_SMS.bn || english.length > ONE_SMS.en)

  function save(event: FormEvent) {
    event.preventDefault()
    if (problem) return
    void run(async () => {
      await apiFetch('/admin/shop/texts', { method: 'PUT', body: { key: line.key, ...next, reason: reason.trim() } })
      onSaved()
    }, 'Saved. The next message has the new words')
  }

  return (
    <Dialog title={line.title ? 'Headline of the message' : 'Sentence of the message'} save={busy ? 'Saving…' : 'Save'} busy={busy || isSame || Boolean(problem)} wide onSubmit={save} onClose={onClose}>
      <OneLanguage label="In Bangla" isBangla rows={3} places={needed(line.standardBn)} standard={forTheEditor(line.standardBn, places, language)} value={bangla} onChange={(text) => setBangla(text.replace(/\n/g, ' '))} />
      <OneLanguage label="In English" rows={3} places={needed(line.standard)} standard={forTheEditor(line.standard, places, language)} value={english} onChange={(text) => setEnglish(text.replace(/\n/g, ' '))} />
      <PlacesProblem text={problem} />
      {isLong ? <p className="note-warn text-sm">This is long for an SMS. A message with more than 70 Bangla or 160 English letters costs more than once.</p> : null}
      {inLanguage('en', line.own, line.ownBn) || !isSame ? (
        <button
          type="button"
          className="btn-text"
          onClick={() => {
            setBangla(forTheEditor(line.standardBn, places, language))
            setEnglish(forTheEditor(line.standard, places, language))
          }}
        >
          Put the text of the system back in
        </button>
      ) : null}
      <ReasonField value={reason} onChange={setReason} often={['Better words', 'Customers did not understand it', 'Mistake corrected']} />
    </Dialog>
  )
}
