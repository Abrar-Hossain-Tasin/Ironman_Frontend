'use client'

import { useCallback, useEffect, useState } from 'react'
import { ClaimCard } from '@/components/claims/claim-card'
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

  if (!issues) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={4} />
  const open = issues.filter((issue) => issue.status === 'open' || issue.status === 'in_review')
  const over = issues.filter((issue) => !open.includes(issue))
  return (
    <div className="space-y-6">
      <section className="space-y-3" aria-label="Without an answer">
        <h2 className="text-lg font-bold text-ironman-navy">Without an answer: {open.length}</h2>
        {open.map((issue) => <ClaimCard key={issue.id} issue={issue} onChanged={() => void load()} />)}
        {open.length ? null : <p className="rounded-lg bg-white p-5 text-gray-700 shadow-soft">Every report has its answer.</p>}
      </section>
      {over.length ? (
        <section className="space-y-3" aria-label="Answered">
          <h2 className="text-lg font-bold text-ironman-navy">Answered in the last 60 days</h2>
          {over.map((issue) => <ClaimCard key={issue.id} issue={issue} onChanged={() => void load()} />)}
        </section>
      ) : null}
    </div>
  )
}
