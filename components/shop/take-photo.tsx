'use client'

import { useRef, useState } from 'react'
import { Camera } from 'lucide-react'
import { mainButton, plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { smaller } from '@/lib/photo'
import { useAction } from '@/lib/use-action'
import type { ShopOrder } from '@/types'

type TakePhotoProps = { pieceId: string; name: string; isNeeded: boolean; onTaken: (order: ShopOrder) => void }

/** Opens the camera of the phone. A photo that could not be sent stays here, so nobody has to take it twice. */
export function TakePhoto({ pieceId, name, isNeeded, onTaken }: TakePhotoProps) {
  const input = useRef<HTMLInputElement>(null)
  const [unsent, setUnsent] = useState<{ file: Blob; takenAt: string } | null>(null)
  const { busy, run } = useAction()

  function send(photo: { file: Blob; takenAt: string } | Promise<{ file: Blob; takenAt: string }>) {
    void run(async () => {
      const { file, takenAt } = await photo
      setUnsent({ file, takenAt })
      const body = new FormData()
      body.append('file', file, 'photo.jpg')
      const order = await apiFetch<ShopOrder>(`/shop/pieces/${pieceId}/photos?takenAt=${encodeURIComponent(takenAt)}`, { method: 'POST', body })
      setUnsent(null)
      onTaken(order)
    }, 'The photo is saved')
  }

  function take(file: File | undefined) {
    const takenAt = new Date().toISOString()
    if (file) send(smaller(file).then((small) => ({ file: small, takenAt })))
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        aria-label={`Photo of ${name}`}
        onChange={(event) => {
          take(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <button type="button" disabled={busy} className={`${isNeeded ? mainButton : plainButton} inline-flex items-center gap-2`} onClick={() => (unsent ? send(unsent) : input.current?.click())}>
        <Camera className="h-5 w-5" aria-hidden />
        {busy ? 'Sending…' : unsent ? 'Send the photo again' : 'Take a photo'}
      </button>
    </>
  )
}
