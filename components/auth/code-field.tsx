'use client'

import { useEffect, useState } from 'react'
import { Field, inputStyle } from '@/components/ui/form'
import { latinDigits } from '@/lib/utils'

/** The backend sends one code a minute to a number or address. */
const WAIT_SECONDS = 60

type CodeFieldProps = {
  value: string
  onChange: (code: string) => void
  /** Only on a computer for testing, where no SMS and no e-mail goes out. */
  testCode?: string
  onSendAgain?: () => Promise<void>
}

/** The six digits from an SMS or an e-mail. */
export function CodeField({ value, onChange, testCode, onSendAgain }: CodeFieldProps) {
  const [wait, setWait] = useState(WAIT_SECONDS)

  useEffect(() => {
    if (wait === 0) return
    const timer = window.setTimeout(() => setWait(wait - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [wait])

  return (
    <div>
      <Field label="Code">
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          required
          value={value}
          onChange={(event) => onChange(latinDigits(event.target.value).replace(/\D/g, '').slice(0, 6))}
          className={`${inputStyle} text-center text-2xl font-bold tracking-[0.4em]`}
        />
      </Field>
      {testCode ? (
        <p className="note-warn mt-2 text-sm">
          This is a test system, so no message was sent. Your code is <strong>{testCode}</strong>.
        </p>
      ) : null}
      {onSendAgain ? (
        <button
          type="button"
          disabled={wait > 0}
          onClick={() => void onSendAgain().then(() => setWait(WAIT_SECONDS))}
          className="btn-text mt-1"
        >
          {wait > 0 ? `Resend the code in ${wait} s` : 'Send a new code'}
        </button>
      ) : null}
    </div>
  )
}
