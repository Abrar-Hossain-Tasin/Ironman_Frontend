'use client'

import { useEffect, useState } from 'react'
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
      <label className="block text-xs font-bold uppercase tracking-wide text-ironman-navy">
        Code
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          required
          value={value}
          onChange={(event) => onChange(latinDigits(event.target.value).replace(/\D/g, '').slice(0, 6))}
          placeholder="123456"
          className="mt-2 w-full rounded-xl border border-ironman-navy-100 bg-white px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] text-ironman-navy outline-none focus:border-ironman-red"
        />
      </label>
      {testCode ? (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Test system, nothing was sent. The code is <strong>{testCode}</strong>.
        </p>
      ) : null}
      {onSendAgain ? (
        <button
          type="button"
          disabled={wait > 0}
          onClick={() => void onSendAgain().then(() => setWait(WAIT_SECONDS))}
          className="mt-2 text-xs font-bold text-ironman-red underline-offset-4 hover:underline disabled:text-gray-500 disabled:no-underline"
        >
          {wait > 0 ? `No code? Send again in ${wait} s` : 'Send a new code'}
        </button>
      ) : null}
    </div>
  )
}
