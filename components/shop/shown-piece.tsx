'use client'

import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { PieceDialog } from '@/components/shop/piece-dialog'
import { LoadError } from '@/components/ui/load-error'
import { ApiError, apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { placeNames } from '@/lib/pieces'
import type { TaggedPieceResponse } from '@/types'

/** Who may open every piece. An ironer or a washer has only the own list, and there the card lights up instead. */
export function useSeesEveryPiece() {
  const [leads, looksAtStains, packs] = [useRight('LEAD_SHOP'), useRight('CONDITION'), useRight('PACK')]
  return leads || looksAtStains || packs
}

/** A message about one piece opens it with ?piece=, whatever list it is on by now. */
export function ShownPiece() {
  const pieceId = useSearchParams().get('piece')
  const [found, setFound] = useState<TaggedPieceResponse | null>(null)
  const [error, setError] = useState<{ text: string; isFinal: boolean } | null>(null)

  const load = useCallback(async () => {
    if (!pieceId) return
    try {
      setFound(await apiFetch<TaggedPieceResponse>(`/shop/pieces/${pieceId}`))
      setError(null)
    } catch (err) {
      setError({ text: err instanceof Error ? err.message : 'The piece could not be loaded.', isFinal: err instanceof ApiError && err.status < 500 })
    }
  }, [pieceId])
  useEffect(() => {
    void load()
  }, [load])

  if (error) return error.isFinal ? <p role="status" className="note-warn mb-5 font-bold">{error.text}</p> : <LoadError text={error.text} onRetry={load} className="mb-5" />
  if (!found) return null
  return (
    <PieceDialog
      order={found.order}
      pieceId={found.pieceId}
      place={`It should be here: ${placeNames[found.place] ?? found.place}${found.person ? `, ${found.person}` : ''}`}
      onChanged={() => {}}
      onClose={() => setFound(null)}
    />
  )
}
