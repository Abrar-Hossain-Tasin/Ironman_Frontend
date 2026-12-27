'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ChangeList } from '@/components/ui/change-list'
import { Dialog, Field, inputStyle, plainButton, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import type { ListsResponse, ListWord } from '@/types/shop'

type ListName = 'expense' | 'mark'

const lists: { list: ListName; words: 'expenses' | 'marks'; title: string; says: string }[] = [
  { list: 'expense', words: 'expenses', title: 'Kinds of expenses', says: 'What can be chosen when somebody writes down an expense.' },
  { list: 'mark', words: 'marks', title: 'Stains and damage', says: 'What can be ticked on a piece before the work. Customers see it on the page of their order.' }
]

/** What can be chosen in the shop and with the money. Old entries keep their word, so nothing is ever deleted. */
export function WordLists() {
  const [all, setAll] = useState<ListsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<{ list: ListName; word: ListWord | null } | null>(null)

  const load = useCallback(
    () =>
      apiFetch<ListsResponse>('/admin/shop/lists').then(
        (answer) => (setAll(answer), setError(null)),
        (err) => setError(err instanceof Error ? err.message : 'The lists could not be loaded.')
      ),
    []
  )
  useEffect(() => {
    void load()
  }, [load])

  if (!all) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={6} />
  return (
    <div className="space-y-6">
      {lists.map(({ list, words, title, says }) => (
        <section key={list} className="card p-5 sm:p-6" aria-label={title}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="heading">{title}</h2>
            <button type="button" className={plainButton} aria-label={`Add to the list: ${title}`} onClick={() => setOpen({ list, word: null })}>
              Add
            </button>
          </div>
          <p className="mt-1 text-sm text-muted">{says}</p>
          <ul className="lines mt-3">
            {all[words].map((word) => (
              <li key={word.code} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <p className="font-bold" translate="no">
                  {word.name} <span className="font-normal text-muted">{word.nameBn}</span>
                </p>
                <div className="flex items-center gap-3">
                  {word.offered ? null : <Badge label="Switched off" tone="gray" />}
                  <button type="button" className={plainButton} aria-label={`Change ${word.name}`} onClick={() => setOpen({ list, word })}>
                    Change
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <ChangeList changes={all.changes} />
      {open ? <OneWord {...open} place={all[open.list === 'expense' ? 'expenses' : 'marks'].length + 1} onSaved={(next) => (setAll(next), setOpen(null))} onClose={() => setOpen(null)} /> : null}
    </div>
  )
}

type OneWordProps = { list: ListName; word: ListWord | null; place: number; onSaved: (all: ListsResponse) => void; onClose: () => void }

function OneWord({ list, word, place, onSaved, onClose }: OneWordProps) {
  const [name, setName] = useState(word?.name ?? '')
  const [nameBn, setNameBn] = useState(word?.nameBn ?? '')
  const [offered, setOffered] = useState(word?.offered ?? true)
  const [displayOrder, setDisplayOrder] = useState(String(word?.displayOrder ?? place))
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const body = { name: name.trim(), nameBn: nameBn.trim(), offered, displayOrder: Number(displayOrder), reason: reason.trim() }
      onSaved(await apiFetch<ListsResponse>(`/admin/shop/lists/${list}${word ? `/${word.code}` : ''}`, { method: word ? 'PUT' : 'POST', body }))
    }, 'Saved')
  }

  return (
    <Dialog title={word?.name ?? (list === 'expense' ? 'Add a kind of expense' : 'Add a stain or damage')} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <Field label="Name in English">
        <input className={inputStyle} required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Name in Bangla">
        <input className={inputStyle} required maxLength={60} lang="bn" value={nameBn} onChange={(event) => setNameBn(event.target.value)} />
      </Field>
      <Field label="Position in the list (1 is first)">
        <input type="number" inputMode="numeric" min={0} max={1000} required className={inputStyle} value={displayOrder} onChange={(event) => setDisplayOrder(event.target.value)} />
      </Field>
      {word?.fixed ? (
        <p className="text-sm text-muted">The system uses this itself, so it cannot be switched off.</p>
      ) : (
        <label className="tap-target flex items-center gap-3">
          <input type="checkbox" checked={offered} onChange={(event) => setOffered(event.target.checked)} />
          Can be chosen
        </label>
      )}
      <ReasonField value={reason} onChange={setReason} often={['We need it often', 'Name corrected', 'Not used any more']} />
    </Dialog>
  )
}
