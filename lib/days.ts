// Days are plain texts, "2026-12-25", the same as in the backend. A Date would turn them into another day
// in some time zones. The clock of the shop counts, not the one of the phone.

const inDhaka = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' })

export function today() {
  return inDhaka.format(new Date())
}

export function dayOf(moment: string) {
  return inDhaka.format(new Date(moment))
}

/** "2026-12-29 16:57", which Excel can sort. */
export const dayAndClock = (moment: string) => `${dayOf(moment)} ${hourAndMinute(moment)}`

export function addDays(day: string, count: number) {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + count)
  return date.toISOString().slice(0, 10)
}

/** "Sat 26 Dec", or "Today" and "Tomorrow". */
export function dayText(day: string, withWords = true) {
  const now = today()
  if (withWords && day === now) return 'Today'
  if (withWords && day === addDays(now, 1)) return 'Tomorrow'
  return new Date(`${day}T00:00:00Z`)
    .toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
    .replace(',', '')
}

/** The same after other words: "Return tomorrow". */
export const dayInside = (day: string) => dayText(day).replace(/^To(day|morrow)/, 'to$1')

/** "2 pm" */
export function hourText(time: string) {
  const [hour, minute] = time.split(':').map(Number)
  const clock = `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, '0')}` : ''}`
  return `${clock} ${hour < 12 ? 'am' : 'pm'}`
}

/** "2 pm – 4 pm" */
export function timeText(window: { startsAt: string; endsAt: string }) {
  return `${hourText(window.startsAt)} – ${hourText(window.endsAt)}`
}

/** The same time in both languages, so that no line breaks inside of it. */
export const wholeTimes = (text: string) => text.replace(/[^,\s][^,]* – [^,]*/g, (time) => time.replace(/ /g, '\u00a0'))

/** "3 minutes ago", for things of the last hours. */
export function agoText(moment: string) {
  const minutes = Math.round((Date.now() - new Date(moment).getTime()) / 60000)
  if (minutes < 2) return 'just now'
  if (minutes < 60) return `${minutes} minutes ago`
  if (minutes < 120) return 'an hour ago'
  return minutes < 24 * 60 ? `${Math.floor(minutes / 60)} hours ago` : `on ${momentText(moment)}`
}

/** The end of a day, for a deadline: "the end of Sat 26 Dec". Midnight alone is read as the wrong day. */
export function deadlineText(moment: string) {
  return `the end of ${dayText(dayOf(new Date(new Date(moment).getTime() - 60_000).toISOString()), false)}`
}

/** "14:05", only to compare and to count with. */
const hourAndMinute = (moment: string) => new Date(moment).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' })

/** "2:05 pm", so the times of the clock read like the times of the visits. */
export function clockText(moment: string | null) {
  if (!moment) return ''
  const [hour, minute] = hourAndMinute(moment).split(':')
  return `${Number(hour) % 12 || 12}:${minute} ${Number(hour) < 12 ? 'am' : 'pm'}`
}

/** The time that was promised for a visit has passed. */
export function isOver(visit: { day: string; endsAt: string }) {
  return `${visit.day} ${visit.endsAt}` < `${today()} ${hourAndMinute(new Date().toISOString())}`
}

/** "2026-12-27T20:07", as the clock in the shop shows it, wherever the computer stands. */
export const shopTime = (moment: string) => new Date(new Date(moment).getTime() + 6 * 3_600_000).toISOString().slice(0, 16)

/** A moment as the shop's clock shows it: "26 Dec, 2:05 pm". */
export function momentText(moment: string) {
  return `${new Date(moment).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Dhaka' })}, ${clockText(moment)}`
}

const banglaMonths = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর']

/** "1 January 2027", in the language of the reader. Server and browser do not spell the Bangla months the same, so they stand here. */
export function fullDay(day: string, language: string) {
  const [year, month, date] = day.split('-').map(Number)
  if (language === 'bn') return `${date} ${banglaMonths[month - 1]}, ${year}`
  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}
