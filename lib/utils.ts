import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/** It has to know our own shadows (tailwind.config.ts), or a later one does not replace an earlier one. */
const twMerge = extendTailwindMerge({ extend: { classGroups: { shadow: [{ shadow: ['out', 'out-sm', 'in', 'in-sm', 'rail', 'main', 'main-in', 'dock', 'over'] }] } } })

/** Who has deleted the own account has no name any more, only a "-". */
export const personName = (name: string) => (name === '-' ? 'Deleted account' : name)

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatBdt(amount: number): string {
  if (amount < 0) return `− ${formatBdt(-amount)}`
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
  return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Dhaka' })
}

/** An id for one tap. crypto.randomUUID is missing on pages without https, for example on a phone in the shop's network. */
export function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
