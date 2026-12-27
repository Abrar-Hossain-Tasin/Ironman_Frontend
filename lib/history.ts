import { claimsOfPay, historySubjects, historyWords } from '@/lib/history-words'
import { dayText, timeText } from '@/lib/days'
import { orderStatuses, partSteps } from '@/lib/orders'
import { policyTitles, type PolicyName } from '@/lib/policies'
import { partName } from '@/lib/site-texts'
import { formatBdt, statusLabel } from '@/lib/utils'
import { workWords } from '@/lib/works'
import type { HistoryEntry, Right } from '@/types'

const money = new Set(['price', 'payment struck out', 'refund', 'refund struck out', 'credit', 'credit struck out', 'expense', 'expense struck out', 'transfer', 'payment checked', 'envelope counted', 'envelope', 'claim', 'claim withdrawn', 'cut from pay'])
const moneyWords = new Set(['delivery_charge', 'free_delivery_from', 'extra_trip_charge', 'change_amount', 'credit_limit', 'ironing_rate', 'price', 'min_order', 'max_discount'])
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
  if (subject === 'role' && what === 'created') return 'Role made'
  if (subject === 'transfer') return what.split(' to ').map((place) => historyWords[place] ?? plain(place)).join(' → ')
  if (what.startsWith('price_')) return 'Price for the ironer'
  if (subject === 'order' && what === 'same_day') return 'Extra price for the same day'
  if (subject === 'status' && what.includes(': ')) {
    const [part, step] = what.split(': ')
    return `${historyWords[part] ?? plain(part)}: ${word(step) ?? plain(step)}`
  }
  return word(what) ?? plain(what)
}

/** It does not count any more. Without the word it reads like a second payment. */
export const isCrossedOut = ({ subject, what }: HistoryEntry) => subject.endsWith('struck out') && !what.includes('struck')

export function aboutText({ subject, about }: HistoryEntry) {
  if (!about) return null
  if (subject === 'role') return rolesText(about)
  if (subject === 'text') return textName(about)
  // The day alone, or behind the name of the one whose envelope it is
  const day = /^(.+, )?(\d{4}-\d\d-\d\d)$/.exec(about)
  if (day) return (day[1] ?? '') + dayText(day[2], false)
  if (subject === 'window') {
    const [startsAt, endsAt] = about.split('-')
    return timeText({ startsAt, endsAt })
  }
  return about
}

/** "policy.refund" is the refund policy, "site.steps.1.title" is step 1, and a message is told by its first words. */
function textName(key: string) {
  const [kind, ...rest] = key.split('.')
  const name = rest.join('.')
  if (kind === 'policy') return policyTitles[name as PolicyName] ?? name
  return kind === 'site' ? partName(name) : `“${name.replace(/\{\d\}/g, '…')}”`
}

/** "ironer, Iron man": the owner wrote the name of an own role, the others come with the system. */
export const rolesText = (value: string | null) => (value ?? '').split(', ').map((one) => (/^[a-z]+(_[a-z]+)*$/.test(one) ? statusLabel(one) : one)).join(', ')

/** "DELIVER, IRON" */
export const worksText = (value: string | null) => (value ?? '').split(', ').map((one) => workWords[one as Right]?.name ?? one).join(', ')

export function valueText({ subject, what }: HistoryEntry, value: string | null) {
  if (value === null) return null
  if (subject === 'account' && (what === 'role' || what === 'created')) return rolesText(value)
  if (what === 'extra_work' || (subject === 'role' && (what === 'work' || what === 'created'))) return worksText(value)
  if ((money.has(subject) || moneyWords.has(what) || what.startsWith('price_')) && value !== '' && !Number.isNaN(Number(value))) return formatBdt(Number(value))
  if (subject === 'identity' && what === 'logo') return value ? 'another logo' : null
  if (what === 'weekly_day_off') return weekdays[Number(value)] ?? value
  // The day and the time of a visit
  const visit = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d)-(\d\d:\d\d)$/.exec(value)
  if (visit) return `${dayText(visit[1], false)}, ${timeText({ startsAt: visit[2], endsAt: visit[3] })}`
  if (value === 'true') return 'yes'
  if (value === 'false') return 'no'
  return word(value) ?? value
}

export const subjectName = (subject: string) => historySubjects[subject] ?? plain(subject)
