'use client'

import { useEffect, useState } from 'react'
import { DateInput } from '@/components/ui/date-input'
import { Field, inputStyle, plainButton } from '@/components/ui/form'
import { HistoryList } from '@/components/ui/history-list'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { addDays, today } from '@/lib/days'
import { historySubjects } from '@/lib/history-words'
import type { HistoryResponse } from '@/types'

/** "A price change from last week can be found in a minute." */
export function AdminHistory() {
  const seesAccounts = useRight('ACCOUNT_HISTORY')
  const [from, setFrom] = useState(addDays(today(), -7))
  const [to, setTo] = useState(today())
  const [subject, setSubject] = useState('')
  const [text, setText] = useState('')
  const [page, setPage] = useState(0)
  const [answer, setAnswer] = useState<HistoryResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [asked, setAsked] = useState(0)
  const reload = () => setAsked((times) => times + 1)

  useEffect(() => {
    let old = false
    const timer = window.setTimeout(() => {
      const asked = new URLSearchParams({ from, to, subject, q: text.trim(), page: String(page) })
      apiFetch<HistoryResponse>(`/admin/history?${asked}`).then(
        (next) => {
          if (old) return
          setAnswer(next)
          setError(null)
        },
        (err) => !old && setError(err instanceof Error ? err.message : 'The history could not be loaded.')
      )
    }, 250)
    return () => {
      old = true
      window.clearTimeout(timer)
    }
  }, [from, to, subject, text, page, asked])

  /** Another question begins at the first page. */
  const ask = (change: () => void) => {
    setPage(0)
    change()
  }

  return (
    <div>
      <section className="card grid grid-cols-[repeat(auto-fit,minmax(min(9rem,100%),1fr))] gap-3 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
        <Field label="From">
          <DateInput className="mt-1.5" value={from} max={to} onChange={(event) => event.target.value && ask(() => setFrom(event.target.value))} />
        </Field>
        <Field label="Until">
          <DateInput className="mt-1.5" value={to} min={from} max={today()} onChange={(event) => event.target.value && ask(() => setTo(event.target.value))} />
        </Field>
        <Field label="What" className="col-span-full sm:col-auto">
          <select className={inputStyle} value={subject} onChange={(event) => ask(() => setSubject(event.target.value))}>
            <option value="">Everything</option>
            {Object.entries(historySubjects)
              .filter(([key]) => (key !== 'account' && key !== 'role') || seesAccounts)
              .map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
          </select>
        </Field>
        <Field label="Name, order or keyword" className="col-span-full sm:col-auto">
          <input className={inputStyle} value={text} placeholder="Shirt" onChange={(event) => ask(() => setText(event.target.value))} />
        </Field>
      </section>

      {error ? <LoadError text={error} onRetry={reload} className="mt-4" /> : null}
      {!answer && !error ? <TableSkeleton rows={8} /> : null}
      {answer && !error ? (
        <section className="card mt-6 p-5 sm:p-6" aria-live="polite">
          <p className="text-sm font-bold">{answer.total === 0 ? 'No changes found.' : answer.total === 1 ? '1 entry' : `${answer.total} entries`}</p>
          <HistoryList entries={answer.entries} />
          {answer.total > answer.size ? (
            <div className="flex items-center justify-between gap-3 py-3">
              <button type="button" className={plainButton} disabled={page === 0} onClick={() => setPage(page - 1)}>
                Newer
              </button>
              <button type="button" className={plainButton} disabled={(page + 1) * answer.size >= answer.total} onClick={() => setPage(page + 1)}>
                Older
              </button>
            </div>
          ) : null}
        </section>
      ) : null}
      <p className="mt-3 text-sm text-muted">Entries cannot be changed or deleted by anyone.</p>
    </div>
  )
}
