'use client'

import { useCallback, useEffect, useState } from 'react'
import { ClaimCard } from '@/components/claims/claim-card'
import { LoadError } from '@/components/ui/load-error'
import { ShownOrder } from '@/components/ui/shown-order'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useRefresh } from '@/lib/use-refresh'
import type { IssueResponse } from '@/types/claims'

/** Every report that has no answer yet, by the time of the answer, and the answers of the last 60 days. */
export function Claims() {
  const [issues, setIssues] = useState<IssueResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setIssues(await apiFetch<IssueResponse[]>('/admin/issues'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The reports could not be loaded.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 60, true)

  if (!issues) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={4} />
  const open = issues.filter((issue) => issue.status === 'open' || issue.status === 'in_review')
  const over = issues.filter((issue) => !open.includes(issue))
  return (
    <div className="space-y-6">
      <ShownOrder list={issues} />
      <section className="space-y-4" aria-label="Without an answer">
        {open.length ? <h2 className="heading">Without an answer: {open.length}</h2> : <p className="card p-5 font-bold">All reports have been answered.</p>}
        {open.map((issue) => <ClaimCard key={issue.id} issue={issue} all={issues} onChanged={() => void load()} />)}
      </section>
      {over.length ? (
        <section className="space-y-4" aria-label="Answered">
          <h2 className="heading">Answered in the last 60 days</h2>
          {over.map((issue) => <ClaimCard key={issue.id} issue={issue} all={issues} onChanged={() => void load()} />)}
        </section>
      ) : null}
    </div>
  )
}
