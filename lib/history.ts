import { claimsOfPay, historySubjects, historyWords } from '@/lib/history-words'
import { dayText, timeText } from '@/lib/days'
import { orderStatuses, partSteps } from '@/lib/orders'
import { formatBdt } from '@/lib/utils'
import type { HistoryEntry } from '@/types'

const money = new Set(['price', 'payment struck out', 'refund', 'credit', 'expense', 'expense struck out', 'transfer', 'payment checked', 'envelope counted', 'claim', 'claim withdrawn', 'cut from pay'])
const moneyWords = new Set(['delivery_charge', 'free_delivery_from', 'extra_trip_charge', 'change_amount', 'credit_limit', 'ironing_rate', 'price'])
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** "delivery_man" becomes "Delivery man". */
function plain(word: string) {
  const words = word.replaceAll('_', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

function word(value: string) {
  const step = (orderStatuses as Record<string, { label: string }>)[value] ?? (partSteps as Record<string, { label: string }>)[value]
  return step?.label ?? historyWords[value] ?? claimsOfPay[value] ?? null
}

/** What was changed, without the name of the thing. */
export function whatText({ subject, what }: HistoryEntry) {
  if (subject === 'price') return 'Price'
  if (subject === 'transfer') return what.split(' to ').map((place) => historyWords[place] ?? plain(place)).join(' → ')
  if (what.startsWith('price_')) return 'Price for the ironer'
  if (subject === 'status' && what.includes(': ')) {
    const [part, step] = what.split(': ')
    return `${historyWords[part] ?? plain(part)}: ${word(step) ?? plain(step)}`
  }
  return word(what) ?? plain(what)
}

export function aboutText({ subject, about }: HistoryEntry) {
  if (!about) return null
  if (/^\d{4}-\d\d-\d\d$/.test(about)) return dayText(about, false)
  if (subject === 'window') {
    const [startsAt, endsAt] = about.split('-')
    return timeText({ startsAt, endsAt })
  }
  return about
}

export function valueText({ subject, what }: HistoryEntry, value: string | null) {
  if (value === null) return null
  if ((money.has(subject) || moneyWords.has(what) || what.startsWith('price_')) && value !== '' && !Number.isNaN(Number(value))) return formatBdt(Number(value))
  if (what === 'weekly_day_off') return weekdays[Number(value)] ?? value
  if (value === 'true') return 'yes'
  if (value === 'false') return 'no'
  return word(value) ?? value
}

export const subjectName = (subject: string) => historySubjects[subject] ?? plain(subject)
