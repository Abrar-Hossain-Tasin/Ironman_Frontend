'use client'

import { useState } from 'react'
import { PieceDialog } from '@/components/shop/piece-dialog'
import { inputStyle, plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { placeNames } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import type { TaggedPieceResponse } from '@/types'

/** A loose piece lies on the table. The number on its tag says whose it is and where it should be. */
export function FindTag() {
  const [number, setNumber] = useState('')
  const [found, setFound] = useState<TaggedPieceResponse | null>(null)
  const { busy, run } = useAction()

  return (
    <>
      <form
        className="mb-5 flex items-center gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          void run(async () => setFound(await apiFetch<TaggedPieceResponse>(`/shop/tags/${Number(number)}`)))
        }}
      >
        <label className="flex items-center gap-3 text-sm font-bold text-muted">
          Tag
          <input className={`${inputStyle} !mt-0 !w-28 text-lg`} type="number" inputMode="numeric" min={1} max={99999} value={number} onChange={(event) => setNumber(event.target.value)} required />
        </label>
        <button type="submit" className={`${plainButton} min-h-12`} disabled={busy || !number}>
          Whose is it?
        </button>
      </form>
      {found ? (
        <PieceDialog
          order={found.order}
          pieceId={found.pieceId}
          place={`It should be here: ${placeNames[found.place] ?? found.place}${found.person ? `, ${found.person}` : ''}`}
          onChanged={() => {}}
          onClose={() => {
            setFound(null)
            setNumber('')
          }}
        />
      ) : null}
    </>
  )
}
