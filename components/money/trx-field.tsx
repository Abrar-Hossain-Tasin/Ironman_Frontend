'use client'

import { useEffect, useRef } from 'react'
import { Field, inputStyle } from '@/components/ui/form'
import { bkashNumber } from '@/lib/orders'
import { cn, latinDigits } from '@/lib/utils'

export const trxProblem = 'This is not a TrxID. It has exactly 10 English letters and digits, at least one of them a digit, like 9KJ7H3B2QA.'

/** The transaction number in the message of bKash. What it looks like stands under the box, and what is wrong with it too. */
export function TrxField({ label, value, big = false, wrong, onChange }: { label: string; value: string; big?: boolean; /** Why the shop did not take this number. */ wrong?: string; onChange: (number: string) => void }) {
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => box.current?.setCustomValidity(value && !bkashNumber.test(value) ? trxProblem : ''), [value])
  return (
    <div>
      <Field label={label} wrong={wrong}>
        <input
          ref={box}
          required
          className={cn(inputStyle, 'font-bold uppercase', big && 'text-2xl')}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
          value={value}
          onChange={(event) => onChange(latinDigits(event.target.value).replace(/\s/g, '').toUpperCase())}
        />
      </Field>
      <p className="mt-1.5 text-sm text-muted">The message of bKash shows it behind “TrxID”: 10 English letters and digits, like 9KJ7H3B2QA.</p>
    </div>
  )
}
