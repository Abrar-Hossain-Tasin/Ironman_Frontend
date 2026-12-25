'use client'

import { useRef, useState } from 'react'
import { Camera } from 'lucide-react'
import { plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { smaller } from '@/lib/photo'
import { useAction } from '@/lib/use-action'
import type { IssueResponse } from '@/types/claims'

/** A photo for a report. It goes to the office and to nobody else. One that could not be sent stays here. */
export function AddPhoto({ issue, onAdded }: { issue: IssueResponse; onAdded: (issue: IssueResponse) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [unsent, setUnsent] = useState<Blob | null>(null)
  const { busy, run } = useAction()

  function send(photo: Blob | Promise<Blob>) {
    void run(async () => {
      const file = await photo
      setUnsent(file)
      const body = new FormData()
      body.append('file', file, 'photo.jpg')
      const saved = await apiFetch<IssueResponse>(`/orders/issues/${issue.id}/photos`, { method: 'POST', body })
      setUnsent(null)
      onAdded(saved)
    }, 'The photo is saved')
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Photo for the report"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) send(smaller(file))
          event.target.value = ''
        }}
      />
      <button type="button" disabled={busy} className={`${plainButton} inline-flex items-center gap-2`} onClick={() => (unsent ? send(unsent) : input.current?.click())}>
        <Camera className="h-5 w-5" aria-hidden />
        {busy ? 'Sending…' : unsent ? 'Send the photo again' : 'Add a photo'}
      </button>
    </>
  )
}
