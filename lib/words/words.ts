import bangla from '@/messages/pages.bn.json'

/** An element inside a sentence, for example a link. It keeps its place in the translated sentence. */
export const mark = (index: number) => `\u0001${index}\u0002`
export const marks = /\u0001(\d+)\u0002/

type Pattern = { longest: string; test: RegExp; places: number[]; says: string; short: boolean }

const sentences = bangla as Record<string, string>
/** The same without capital letters, because "Shift Lead" and "Shift lead" are one word. */
const small = new Map(Object.entries(sentences).filter(([english]) => /^[A-Z][^{]*$/.test(english)).map(([english, says]) => [english.toLowerCase(), says]))
/** Clothes, work and areas. The owner gives them a Bangla name in the settings. */
const names = new Map<string, string>()
const said = new Map<string, string>()
let patterns: Pattern[] | null = null

export function learnNames(all: Iterable<[string, string]>) {
  names.clear()
  for (const [english, says] of all) names.set(english, says)
  said.clear()
}

/** "Paid {0} by {1}" finds "Paid 40 by Rafi". The one with the most fixed words comes first. */
function allPatterns() {
  patterns ??= Object.entries(sentences)
    .filter(([english]) => /\{\d\}/.test(english))
    .map(([english, says]) => {
      const fixed = english.split(/\{\d\}/)
      return {
        size: fixed.join('').length,
        longest: fixed.reduce((one, other) => (other.length > one.length ? other : one)),
        test: new RegExp(`^${fixed.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([^]*?)')}$`),
        places: [...english.matchAll(/\{(\d)\}/g)].map((found) => Number(found[1])),
        says,
        short: !/[:“]/.test(english) && fixed.join('').replace(/[^A-Za-z]/g, '').length < 12
      }
    })
    .sort((one, other) => other.size - one.size)
  return patterns
}

const dayWords: Record<string, string> = {
  Mon: 'সোম', Tue: 'মঙ্গল', Wed: 'বুধ', Thu: 'বৃহস্পতি', Fri: 'শুক্র', Sat: 'শনি', Sun: 'রবি',
  Jan: 'জানুয়ারি', Feb: 'ফেব্রুয়ারি', Mar: 'মার্চ', Apr: 'এপ্রিল', May: 'মে', Jun: 'জুন',
  Jul: 'জুলাই', Aug: 'আগস্ট', Sep: 'সেপ্টেম্বর', Sept: 'সেপ্টেম্বর', Oct: 'অক্টোবর', Nov: 'নভেম্বর', Dec: 'ডিসেম্বর'
}

const partOfDay = (hour: number) => (hour < 4 || hour >= 20 ? 'রাত' : hour < 6 ? 'ভোর' : hour < 12 ? 'সকাল' : hour < 15 ? 'দুপুর' : hour < 18 ? 'বিকাল' : 'সন্ধ্যা')

/** "Sat 26 Dec, 14:05" and "10 am – 12 pm" */
function dayInBangla(text: string) {
  const clock = text.replace(/\b(\d{1,2})(:\d\d)? (am|pm)\b/g, (_, hour, minutes, half) => `${partOfDay((Number(hour) % 12) + (half === 'pm' ? 12 : 0))} ${hour}${minutes ?? 'টা'}`)
  const words = clock.match(/[A-Za-z]+/g)
  if (!words) return clock
  return words.every((word) => word in dayWords) ? clock.replace(/[A-Za-z]+/g, (word) => dayWords[word]) : null
}

/** Two small words one after the other: then somebody has typed this, or it has no Bangla yet. The same for an icon with a word. */
const isSentence = (text: string) => /[a-z]{2,} [a-z]{2,}|\u0002 ?[A-Za-z]/.test(text)

/** "Suit, Dry Clean, IRM-20261225-0002" and "Cleaning 3" */
function listInBangla(text: string, depth: number) {
  const counted = /^(?!BDT)([A-Za-z ]+)( \d+)$/.exec(text)
  if (counted) return inBangla(counted[1], depth + 1) + counted[2]
  const pieces = text.split(/(, | · |: | – )/)
  if (pieces.length < 3) return null
  const spoken = pieces.map((piece, index) => (index % 2 ? piece : inBangla(piece, depth + 1)))
  return spoken.some((piece, index) => index % 2 === 0 && piece === pieces[index] && /^[a-z]|[a-z] [a-z]/.test(piece)) ? null : spoken.join('')
}

/** Keeps the spaces around the words. */
function part(text: string, depth: number) {
  const [, before, words, after] = /^(\s*)([^]*?)(\s*)$/.exec(text)!
  return before + inBangla(words, depth) + after
}

function inBangla(text: string, depth: number): string {
  if (!/[A-Za-z]/.test(text)) return text
  const known = sentences[text] ?? names.get(text) ?? (/^[A-Z]/.test(text) ? small.get(text.toLowerCase()) : undefined) ?? dayInBangla(text)
  if (known) return known
  if (depth > 3) return text
  for (const pattern of allPatterns()) {
    const found = text.includes(pattern.longest) ? pattern.test.exec(text) : null
    if (found) {
      const values = new Map(pattern.places.map((place, index) => [place, part(found[index + 1], depth + 1)]))
      // "{0} of {1}" must not be found in what somebody has typed
      if (pattern.short && [...values.values()].some(isSentence)) continue
      return pattern.says.replace(/\{(\d)\}/g, (_, place) => values.get(Number(place)) ?? '')
    }
  }
  return listInBangla(text, depth) ?? text
}

/** The sentence in the language of the person. What has no Bangla yet stays as it is. */
export function say(text: string, language: string) {
  if (language !== 'bn') return text
  let answer = said.get(text)
  if (answer === undefined) {
    answer = part(text, 0)
    if (said.size > 5000) said.clear()
    said.set(text, answer)
  }
  return answer
}
