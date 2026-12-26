'use client'

import { useEffect, useState } from 'react'
import { plainButton } from '@/components/ui/form'
import { HistoryList } from '@/components/ui/history-list'
import { apiFetch } from '@/lib/api'
import type { HistoryEntry } from '@/types'

/** Everything that was done with this order, and by whom. Loaded only if somebody asks. */
export function OrderHistory({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false)
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null)

  useEffect(() => {
    if (open) apiFetch<HistoryEntry[]>(`/admin/orders/${orderId}/history`).then(setEntries, () => setEntries([]))
  }, [open, orderId])

  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="heading">Order history</h2>
        <button type="button" className={plainButton} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Show'}
        </button>
      </div>
      {open && entries ? <HistoryList entries={entries} ofOrder /> : null}
    </section>
  )
}
