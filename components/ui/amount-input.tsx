'use client'

import { useEffect, useRef, type ComponentProps } from 'react'
import { formatBdt, latinDigits } from '@/lib/utils'

type AmountInputProps = Omit<ComponentProps<'input'>, 'type' | 'min' | 'max' | 'value'> & {
  value: string
  min?: number
  max?: number
  /** Notes and coins, or a number that is not money: no part of one. */
  whole?: boolean
  /** Clothes or percent, and not taka. */
  pieces?: boolean
}

/** What is wrong with an amount that somebody types. Empty: nothing. */
export function amountProblem(typed: string, { min = 0.01, max, whole = false, pieces = false }: Pick<AmountInputProps, 'min' | 'max' | 'whole' | 'pieces'>) {
  const text = typed.trim()
  if (!text) return ''
  if (/^-\d/.test(text)) return min > 0 && min < 1 ? 'Please enter more than 0.' : `Please enter ${min} or more.`
  if (whole && !/^\d+$/.test(text)) return 'Please enter a whole number, without a comma or point.'
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return 'Please enter the amount like 350 or 350.50, without a comma.'
  if (Number(text) < min) return min < 1 ? 'Please enter more than 0.' : `Please enter ${min} or more.`
  if (max !== undefined && Number(text) > max) return pieces ? `Please enter ${max} or less.` : `Please enter ${formatBdt(max)} or less.`
  return ''
}

/** Taka. A field for numbers would drop the comma of "1,50" without a word, and does not know Bangla digits. */
export function AmountInput({ value, min, max, whole, pieces, required = true, onChange, ...input }: AmountInputProps) {
  const field = useRef<HTMLInputElement>(null)
  const problem = amountProblem(value, { min, max, whole, pieces })
  useEffect(() => field.current?.setCustomValidity(problem), [problem])
  return (
    <input
      {...input}
      ref={field}
      type="text"
      inputMode={whole ? 'numeric' : 'decimal'}
      autoComplete="off"
      required={required}
      value={value}
      onChange={(event) => {
        event.target.value = latinDigits(event.target.value)
        onChange?.(event)
      }}
    />
  )
}
