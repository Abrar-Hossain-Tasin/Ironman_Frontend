import bangla from '@/messages/pages.bn.json'

/** An element inside a sentence, for example a link. It keeps its place in the translated sentence. */
export const mark = (index: number) => `\u0001${index}\u0002`
export const marks = /\u0001(\d+)\u0002/

type Pattern = { longest: string; test: RegExp; places: number[]; says: string; short: boolean; starts: boolean }

const sentences = bangla as Record<string, string>
/** The same without capital letters, because "Shift Lead" and "Shift lead" are one word. */
const small = new Map(Object.entries(sentences).filter(([english]) => !english.includes('{')).map(([english, says]) => [english.toLowerCase(), says]))
/** Clothes, work and areas. The owner gives them a Bangla name in the settings. */
const names = new Map<string, string>()
const said = new Map<string, string>()
let patterns: Pattern[] | null = null

export function learnNames(all: Iterable<[string, string]>) {
  names.clear()
  for (const [english, says] of all) names.set(english, says)
  said.clear()
}

/** Of two values side by side the first one takes all, for example a name and an addition that is not there. */
function finder(fixed: string[]) {
  const whole = fixed
    .map((words, index) => words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (index === fixed.length - 1 ? '' : index < fixed.length - 2 && fixed[index + 1] === '' ? '([^]*)' : '([^]*?)'))
    .join('')
  // Without the value there is no space either
  return new RegExp(`^${whole.replace(/^\(\[\^\]\*\?\) /, '(?:([^]*?) )?').replace(/ \(\[\^\]\*\?\)$/, '(?: ([^]*?))?')}$`)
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
        test: finder(fixed),
        places: [...english.matchAll(/\{(\d)\}/g)].map((found) => Number(found[1])),
        says,
        starts: english.startsWith('{0}'),
        short: !/[:“]/.test(english) && fixed.join('').replace(/[^A-Za-z]/g, '').length < 10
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

/** Two small words one after the other, also with an "a" between them: then somebody has typed this, or it has no Bangla yet. The same for an icon with a word. */
const isSentence = (text: string) => /[a-z]{2,} (?:a )?[a-z]{2,}|\u0002 ?[A-Za-z]/.test(text.replace(/“[^”]*”/g, ''))

/** What stands between “ and ” somebody has typed, or it is a reason that the page offers. */
const quoted = (text: string) => (/^“[^”]*”$/.test(text) ? `“${small.get(text.slice(1, -1).toLowerCase()) ?? text.slice(1, -1)}”` : text)

const separators = /(“[^”]*”)|(, | · |: | – | → | × )/

/** "Suit, Dry Clean, IRM-20261225-0002", "Cleaning 3" and "Missing cash BDT 350" */
function listInBangla(text: string, depth: number): string | null {
  const counted = /^(?!BDT)([^:→“]*?[^,:→“ \d])( \d+| BDT [\d.,-]*\d)$/.exec(text)
  if (counted && (small.has(counted[1].toLowerCase()) || !counted[1].includes(', '))) return inBangla(counted[1], depth + 1) + part(counted[2], depth + 1)
  const pieces = text.split(separators).filter((piece) => piece !== undefined)
  if (pieces.length < 3) return null
  // "House 3, mess on the 2nd floor, Sector 4, Block A to D": the street is typed, the area behind it has a Bangla name
  const isAddress = (behind: string) => [...names.keys()].some((name) => behind.includes(`, ${name}`))
  let answer = ''
  for (let first = 0; first < pieces.length; first++) {
    const separator = first > 0 && separators.exec(pieces[first])?.[0] === pieces[first]
    if (separator) {
      answer += quoted(pieces[first])
      continue
    }
    // "Low heat, one dot" is one word of the list, and so is an area "Sector 4, Block A to D"
    let last = Math.min(first + 6, pieces.length - 1)
    const isOne = (words: string) => names.has(words) || small.has(words.replace(/ BDT [\d.,-]+$/, '').toLowerCase())
    while (last > first && !isOne(pieces.slice(first, last + 1).join(''))) last--
    const piece = pieces.slice(first, last + 1).join('')
    const spoken = part(piece, depth + 1)
    // "plus a refund of BDT 90": only the amount at the end was understood
    if (piece.startsWith(spoken.replace(/ [\d.,-]+ টাকা$/, '')) && isSentence(piece) && !isAddress(pieces.slice(last + 1).join(''))) return null
    answer += spoken
    first = last
  }
  return answer
}

/** "Sohel came. 25 Dec, 14:05, written by Rashed": one sentence after the other, and each has its own stop. */
function sentencesInBangla(text: string, depth: number): string | null {
  const all = text.split(/(?<=[.!?]) (?=[A-Z“\d\u0001])/)
  if (all.length > 1) {
    const spoken = all.map((one) => part(one, depth + 1))
    return spoken.some((one, index) => (one === all[index] && /\b[a-z]{2,}\b/.test(one)) || isSentence(one)) ? null : spoken.map((one) => one.replace(/(?<!^\d+)\.$/, '।')).join(' ')
  }
  if (!/[^.]\.$/.test(text)) return null
  const spoken = part(text.slice(0, -1), depth + 1)
  return spoken === text.slice(0, -1) ? null : `${spoken}।`
}

/** Keeps the spaces around the words. */
function part(text: string, depth: number) {
  const [, before, words, after] = /^(\s*)([^]*?)(\s*)$/.exec(text)!
  return before + inBangla(words, depth) + after
}

/** "Shirt, Iron" with an element right behind it, that often shows nothing. */
function beforeElement(text: string, depth: number) {
  const found = /^([^]*[^\s\u0002])((?:\u0001\d+\u0002)+)$/.exec(text)
  return found ? part(found[1], depth + 1) + found[2] : null
}

/** The Bangla of a word or a sentence without places. */
const exactly = (text: string) => (/[A-Za-z]/.test(text) ? sentences[text] ?? names.get(text) ?? small.get(text.toLowerCase()) ?? dayInBangla(text) : text)

function inBangla(text: string, depth: number): string {
  const known = exactly(text)
  if (known !== null) return known
  if (depth > 5 || /^“[^”]*”$/.test(text)) return quoted(text)
  // "Piece is missing: 1", where every part is known
  const parts = text.split(separators).map((piece) => (piece === undefined ? '' : exactly(piece)))
  if (parts.length > 1 && parts.every((piece) => piece !== null)) return parts.join('')
  const each = /[.!?] [^a-z]/.test(text) ? sentencesInBangla(text, depth) : null
  if (each) return each
  for (const pattern of allPatterns()) {
    const found = text.includes(pattern.longest) ? pattern.test.exec(text) : null
    if (found) {
      const values = new Map(pattern.places.map((place, index) => [place, part(found[index + 1] ?? '', depth + 1)]))
      // "01700000011, 2 orders until now" is a list, and only the end of it is this sentence
      const list = pattern.starts && /,( |$)/.test(values.get(0) ?? '') ? listInBangla(text, depth) : null
      if (list) return list
      // "{0} of {1}" must not be found in what somebody has typed
      if (pattern.short && [...values.values()].some((value) => isSentence(value) || /,( |$)/.test(value))) continue
      // Nor "Repair of a machine": what is counted is a number
      if (pattern.short && pattern.places.some((place) => pattern.says.includes(`{${place}}টি`) && !/^[\d০-৯\u0001]/.test(values.get(place) ?? ''))) continue
      return pattern.says.replace(/\{(\d)\}/g, (_, place) => values.get(Number(place)) ?? '')
        // "2টি কাপড়" with an ending is one word. After a name the line stays
        .replace(/(টি কাপড়)-(?:এ(র)|(কে|তে|ে)(?![ঀ-৿]))/g, (_, word, of, end) => word + (of ? 'ের' : end))
    }
  }
  return sentencesInBangla(text, depth) ?? listInBangla(text, depth) ?? beforeElement(text, depth) ?? text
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
