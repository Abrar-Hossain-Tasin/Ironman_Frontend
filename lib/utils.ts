import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatBdt(amount: number) {
  return `BDT ${amount.toLocaleString('en-BD')}`
}

export function statusLabel(status: string) {
  return status
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function isoDate(daysFromNow = 0) {
  const date = new Date()
  date.setDate(date.getDate() + daysFromNow)
  return date.toISOString().slice(0, 10)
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
