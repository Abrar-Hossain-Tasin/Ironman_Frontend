'use client'

import { useRef } from 'react'
import { Camera } from 'lucide-react'
import { mainButton, plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { smaller } from '@/lib/photo'
import { useAction } from '@/lib/use-action'
import type { Unsent } from '@/lib/unsent'
import type { ShopOrder } from '@/types'

type Photo = NonNullable<Unsent['photo']>
type TakePhotoProps = { pieceId: string; name: string; isNeeded: boolean; unsent: Unsent['photo']; onUnsent: (photo: Unsent['photo']) => void; onTaken: (order: ShopOrder) => void }

/** Opens the camera of the phone. A photo that could not be sent stays on this device, so nobody has to take it twice. */
export function TakePhoto({ pieceId, name, isNeeded, unsent, onUnsent, onTaken }: TakePhotoProps) {
  const input = useRef<HTMLInputElement>(null)
  const { busy, run } = useAction()

  function send(photo: Photo | Promise<Photo>) {
    void run(async () => {
      const { file, takenAt } = await photo
      onUnsent({ file, takenAt })
      const body = new FormData()
      body.append('file', file, 'photo.jpg')
      const order = await apiFetch<ShopOrder>(`/shop/pieces/${pieceId}/photos?takenAt=${encodeURIComponent(takenAt)}`, { method: 'POST', body })
      onUnsent(undefined)
      onTaken(order)
    }, 'The photo has been saved')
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
      <button type="button" disabled={busy} className={isNeeded || unsent ? mainButton : plainButton} onClick={() => (unsent ? send(unsent) : input.current?.click())}>
        <Camera className="h-5 w-5" aria-hidden />
        {busy ? 'Sending…' : unsent ? 'Send the photo again' : 'Take a photo'}
      </button>
      {unsent && !busy ? (
        <button type="button" className={plainButton} onClick={() => input.current?.click()}>
          Take another one
        </button>
      ) : null}
    </>
  )
}
