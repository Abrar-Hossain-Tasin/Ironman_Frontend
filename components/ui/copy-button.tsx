'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

/** Not there on an address without https. The text beside it can be marked by hand then. */
export function CopyButton({ text }: { text: string }) {
  const [isCopied, setIsCopied] = useState(false)
  if (!navigator.clipboard) return null
  return (
    <button type="button" onClick={() => navigator.clipboard.writeText(text).then(() => setIsCopied(true), () => {})} className="btn-text min-w-0 px-3">
      {isCopied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      <span>{isCopied ? 'Copied' : 'Copy'}</span>
    </button>
  )
}
