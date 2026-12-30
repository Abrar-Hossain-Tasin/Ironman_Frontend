import { useLocale } from 'next-intl'
import { wholeTimes } from '@/lib/days'
import { say } from '@/lib/words/words'

/** "Return tomorrow, 2 pm – 4 pm" in a narrow place: the line breaks before the time, and never inside of it. */
export function OneLine({ text }: { text: string }) {
  return <span translate="no">{wholeTimes(say(text, useLocale()))}</span>
}
