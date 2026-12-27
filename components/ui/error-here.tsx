'use client'

import { useEffect } from 'react'
import { takeErrors } from '@/lib/toast'
import { useBoxError } from '@/lib/use-box-error'

/** What went wrong stands here, beside the button, and not over the page where it would hide the fields. */
export function ErrorHere() {
  const wrong = useBoxError()
  useEffect(takeErrors, [])
  // A box above the page shows it itself
  if (!wrong || document.querySelector('[aria-modal="true"]')) return null
  return (
    <p role="alert" className="note-bad font-bold text-bad">
      {wrong}
    </p>
  )
}
