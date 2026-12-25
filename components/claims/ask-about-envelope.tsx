'use client'

import { useState } from 'react'
import { AskWorker } from '@/components/claims/ask-worker'
import { plainButton } from '@/components/ui/form'
import { useRight } from '@/lib/auth-store'
import { dayText } from '@/lib/days'
import type { EnvelopeResponse } from '@/types/money'

/** Money was missing in the envelope. Only the owner can ask somebody to pay for it. */
export function AskAboutEnvelope({ envelope }: { envelope: EnvelopeResponse }) {
  const decides = useRight('DECIDE')
  const [open, setOpen] = useState(false)
  const missing = -(envelope.difference ?? 0)
  if (!decides || missing <= 0) return null
  return (
    <>
      <button type="button" className={`${plainButton} mt-2`} aria-label={`Shall ${envelope.man} pay for it?`} onClick={() => setOpen(true)}>
        Shall {envelope.man} pay for it?
      </button>
      {open ? <AskWorker envelopeId={envelope.id} people={[{ id: envelope.manId, name: envelope.man }]} loss={missing} about={`the money of ${dayText(envelope.day, false)}`} onDone={() => setOpen(false)} onClose={() => setOpen(false)} /> : null}
    </>
  )
}
