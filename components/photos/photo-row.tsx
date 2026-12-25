'use client'

import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { loadFile } from '@/lib/api'
import { momentText } from '@/lib/days'
import type { PhotoResponse } from '@/types'

/** Small pictures, and a tap shows one big. Nobody can open them without signing in, so they come through the backend. */
export function PhotoRow({ photos, of }: { photos: PhotoResponse[]; of: string }) {
  const [big, setBig] = useState<PhotoResponse | null>(null)
  if (photos.length === 0) return null
  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {photos.map((photo, index) => (
          <li key={photo.id}>
            <button type="button" className="focus-ring block h-20 w-20 overflow-hidden rounded-lg border border-ironman-navy-100 bg-ironman-navy-50" aria-label={`Photo ${index + 1} of ${of}`} onClick={() => setBig(photo)}>
              <Picture id={photo.id} />
            </button>
          </li>
        ))}
      </ul>
      {big ? (
        <Modal title={of} onClose={() => setBig(null)}>
          <Picture id={big.id} big />
          <p className="mt-3 text-sm text-gray-700">
            {big.purpose === 'found' ? 'Found during the work' : big.purpose === 'claim' ? 'With the report' : 'Before the work'}, {momentText(big.takenAt)}
            {big.takenBy ? `, ${big.takenBy}` : ''}
          </p>
        </Modal>
      ) : null}
    </>
  )
}

function Picture({ id, big = false }: { id: string; big?: boolean }) {
  const [url, setUrl] = useState<string | null>(null)
  const [isGone, setIsGone] = useState(false)

  useEffect(() => {
    let mine: string | null = null
    let isOver = false
    loadFile(`/photos/${id}`).then(
      (file) => {
        if (isOver) return
        mine = URL.createObjectURL(file)
        setUrl(mine)
      },
      () => setIsGone(true)
    )
    return () => {
      isOver = true
      if (mine) URL.revokeObjectURL(mine)
    }
  }, [id])

  if (isGone) return <span className="block p-2 text-xs text-gray-700">The photo did not load.</span>
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt="" className={big ? 'w-full rounded-lg' : 'h-full w-full object-cover'} /> : <span className="block h-full min-h-20 w-full animate-pulse bg-ironman-navy-50" />
}
