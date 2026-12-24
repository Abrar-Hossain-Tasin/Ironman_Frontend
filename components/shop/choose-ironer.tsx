'use client'

import { useEffect, useState } from 'react'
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
  useEffect(() => {
    apiFetch<Ironer[]>('/shop/ironers').then(setIroners, () => setIroners([]))
  }, [])
  const others = ironers?.filter((ironer) => ironer.id !== now).sort((one, other) => one.pieces - other.pieces)

  return (
    <Modal title={title} onClose={onClose}>
      {others?.length === 0 ? <p className="text-gray-700">There is no {now ? 'other ' : ''}ironer with an account that is switched on.</p> : null}
      <ul className="space-y-2">
        {others?.map((ironer) => (
          <li key={ironer.id}>
            <button type="button" disabled={busy} onClick={() => onChoose(ironer.id)} className="focus-ring flex min-h-14 w-full items-center justify-between rounded-lg border-2 border-ironman-navy-100 px-4 text-left text-lg font-bold text-ironman-navy disabled:opacity-60">
              {ironer.name}
              <span className="text-sm font-normal text-gray-600">{ironer.pieces ? `has ${pieces(ironer.pieces)}` : 'has nothing now'}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
