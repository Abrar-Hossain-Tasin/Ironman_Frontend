'use client'

import { mainButton, plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { tagText, withoutPhoto } from '@/lib/pieces'
import type { ShopPart } from '@/types'

type NoPhotoProps = { part: ShopPart; busy: boolean; go: string; onGo: () => void; onClose: () => void }

/** Asked once before the work begins. A broken camera does not stop the shop, but nobody goes on without knowing it. */
export function NoPhoto({ part, busy, go, onGo, onClose }: NoPhotoProps) {
  const open = withoutPhoto(part)
  const tags = tagText(open.map((piece) => piece.tag))
  return (
    <Modal title="Photos first" onClose={onClose}>
      <p className="text-lg">
        {open.length === 1 ? 'One piece has no photo yet' : `${open.length} pieces have no photo yet`}
        {tags ? `: tag ${tags}` : ''}.
      </p>
      <p className="mt-2">The photo proves how the piece came to us. After the work begins it is too late for one. Please tell the stain expert or the shift lead.</p>
      <div className="mt-5 grid gap-3">
        <button type="button" className={`${mainButton} min-h-14`} onClick={onClose}>
          Wait for the photos
        </button>
        <button type="button" className={`${plainButton} min-h-14`} disabled={busy} onClick={onGo}>
          {go}
        </button>
      </div>
    </Modal>
  )
}
