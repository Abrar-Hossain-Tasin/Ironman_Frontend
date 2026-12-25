'use client'

import { useCallback, useEffect, useState } from 'react'
import { PayCutCard } from '@/components/claims/pay-cut-card'
import { apiFetch } from '@/lib/api'
import type { PayCut } from '@/types/claims'

/** Open ones, and the ones of the last weeks. For the accounts admin, who pays so much less. */
export function PayCuts() {
  const [cuts, setCuts] = useState<PayCut[]>([])

  const load = useCallback(async () => {
    setCuts(await apiFetch<PayCut[]>('/admin/pay-cuts').catch(() => []))
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  if (!cuts.length) return null
  return (
    <section className="space-y-3" aria-label="Cuts from a pay">
      <h2 className="text-lg font-bold text-ironman-navy">Cuts from a pay</h2>
      <p className="text-sm text-gray-700">Only the owner decides one, in writing, and only after the person has answered. What is cut is taken off the pay of the days in which it was decided.</p>
      {cuts.map((cut) => <PayCutCard key={cut.id} cut={cut} onChanged={() => void load()} />)}
    </section>
  )
}
