import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/** It has to know our own shadows (tailwind.config.ts), or a later one does not replace an earlier one. */
const twMerge = extendTailwindMerge({ extend: { classGroups: { shadow: [{ shadow: ['out', 'out-sm', 'in', 'in-sm', 'rail', 'main', 'main-in', 'dock', 'over'] }] } } })

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatBdt(amount: number) {
  // "+ 0" makes a plain zero of minus zero
  return `BDT ${(amount + 0).toLocaleString('en-BD', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 })}`
}

export function statusLabel(status: string) {
  return status
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

/** ০১৭ from a Bangla keyboard becomes 017. */
export function latinDigits(typed: string) {
  return typed.replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))
}

/** A mobile number of Bangladesh the way the backend saves it, +8801XXXXXXXXX. Null, if it is none. */
export function phoneNumber(typed: string) {
  const mobile = /^(?:(?:\+|00)?880|0)?(1[3-9]\d{8})$/.exec(latinDigits(typed).replace(/[\s().-]/g, ''))
  return mobile ? `+880${mobile[1]}` : null
}

/** The way everybody writes it: 01712345678. */
export function localPhone(phone?: string | null) {
  return phone?.replace(/^\+88/, '') ?? ''
}

export function dateAndTime(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}
