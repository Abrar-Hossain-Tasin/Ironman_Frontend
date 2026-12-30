'use client'

import { useCallback, useEffect, useState } from 'react'
import { LoadError } from '@/components/ui/load-error'
import { Modal } from '@/components/ui/modal'
import { apiFetch } from '@/lib/api'
import { pieces } from '@/lib/orders'
import type { Ironer } from '@/types'

type ChooseIronerProps = {
  title?: string
  /** Who has it now, and is not offered. */
  now: string | null
  busy: boolean
  onChoose: (id: string) => void
  onClose: () => void
}

/** The one with the fewest pieces stands first. */
export function ChooseIroner({ title = 'Who irons it?', now, busy, onChoose, onClose }: ChooseIronerProps) {
  const [ironers, setIroners] = useState<Ironer[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(async () => {
    try {
      setIroners(await apiFetch<Ironer[]>('/shop/ironers'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The ironers could not be loaded.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  const others = ironers?.filter((ironer) => ironer.id !== now).sort((one, other) => one.pieces - other.pieces)

  return (
    <Modal title={title} onClose={onClose}>
      {!ironers && error ? <LoadError text={error} onRetry={load} /> : null}
      {others?.length === 0 ? <p>There is no {now ? 'other ' : ''}ironer with an account that is switched on.</p> : null}
      <ul className="space-y-3">
        {others?.map((ironer) => (
          <li key={ironer.id}>
            <button type="button" disabled={busy} onClick={() => onChoose(ironer.id)} className="option flex min-h-14 w-full items-center justify-between gap-3 py-2 text-lg font-bold">
              {ironer.name}
              <span className="text-sm font-normal text-muted">{ironer.pieces ? `has ${pieces(ironer.pieces)}` : 'has nothing now'}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
