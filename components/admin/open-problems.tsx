'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { problemKinds } from '@/lib/claims'
import { useRefresh } from '@/lib/use-refresh'
import type { Problem } from '@/types/claims'

/** What needs somebody now, counted. The page "Problems" has each of them. */
export function OpenProblems() {
  const [problems, setProblems] = useState<Problem[] | null>(null)
  const load = useCallback(async () => {
    await apiFetch<Problem[]>('/admin/problems').then(setProblems, () => {})
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 60)

  if (!problems?.length) return null
  const kinds = Object.entries(problemKinds).map(([kind, { title }]) => ({ kind, title, count: problems.filter((one) => one.kind === kind).length }))
  return (
    <section className="card p-5 sm:p-6" aria-label="Needs somebody now">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="heading">Needs somebody now</h2>
        <Link href="/admin/problems" className="btn-text">
          All problems
        </Link>
      </div>
      <ul className="mt-3 flex flex-wrap gap-3">
        {kinds.filter((one) => one.count > 0).map((one) => (
          <li key={one.kind}>
            <Link href={`/admin/problems#${one.kind}`} className="btn-plain gap-2 px-4">
              {one.title} <strong className="text-ironman-red-dark">{one.count}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
