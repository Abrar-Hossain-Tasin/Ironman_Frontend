import bangla from '@/messages/pages.bn.json'

/*
 * messages/pages.bn.json comes with every page: what a visitor and a customer can see, and the answers of the backend.
 * messages/office.bn.json has what only the pages of the shop and the office say. lib/words/office.ts loads it for them.
 */

/** An element inside a sentence, for example a link. It keeps its place in the translated sentence. */
export const mark = (index: number) => `\u0001${index}\u0002`
export const marks = /\u0001(\d+)\u0002/

type Pattern = { longest: string; test: RegExp; places: number[]; says: string; short: boolean; starts: boolean; money: number[] }

const sentences: Record<string, string> = { ...bangla }
/** The same without capital letters, because "Shift Lead" and "Shift lead" are one word. */
const small = new Map<string, string>()
/** Clothes, work and areas. The owner gives them a Bangla name in the settings. */
const names = new Map<string, string>()
const said = new Map<string, string>()
let patterns: Pattern[] | null = null
/** The names of buttons and pages that stand in quotes in our own sentences, for example “Confirm booking”. */
const ownQuotes = new Set<string>()

export function learnSentences(more: Record<string, string>) {
  Object.assign(sentences, more)
  for (const [english, says] of Object.entries(more)) {
    if (!english.includes('{')) small.set(english.toLowerCase(), says)
    for (const [, words] of english.matchAll(/“([^”{]*)”/g)) ownQuotes.add(words)
  }
  patterns = null
  said.clear()
}
learnSentences(bangla)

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
        money: fixed.slice(0, -1).flatMap((words, index) => (words.endsWith('BDT ') ? [index] : [])),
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

/** The dot of "Md. Babul", "Mr. Karim" or "A. Rahman" ends no sentence: it belongs to the name. */
const nextSentence = /(?<=[.!?])(?<!(?:^|[\s(“])(?:Md|Mr|Mrs|Ms|Mst|Dr|Mohd|Prof|Engr|Sk|Jr|Sr|St|[A-Z])\.) (?=[A-Z“\d\u0001])/

/** "Sohel came. 25 Dec, 14:05, written by Rashed": one sentence after the other, and each has its own stop. */
function sentencesInBangla(text: string, depth: number): string | null {
  const all = text.split(nextSentence)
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
  const each = text.split(nextSentence).length > 1 ? sentencesInBangla(text, depth) : null
  if (each) return each
  for (const pattern of allPatterns()) {
    const found = text.includes(pattern.longest) ? pattern.test.exec(text) : null
    if (found) {
      // "500 : soap" is no amount: only a number, or an element with one, stands before "টাকা"
      if (pattern.money.some((index) => !/^(?:-?[\d.,]*\d|\u0001\d+\u0002)?$/.test((found[index + 1] ?? '').trim()))) continue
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
  return sentencesInBangla(text, depth) ?? listInBangla(text, depth) ?? beforeElement(text, depth) ?? amountWithElements(text) ?? text
}

/** "BDT 500 " with only elements and signs behind it */
function amountWithElements(text: string) {
  const found = /^BDT (-?[\d.,]*\d)([^A-Za-z]*)$/.exec(text)
  return found ? `${found[1]} টাকা${found[2]}` : null
}

const HELD = 0xe300
const held = /[\ue300-\ue3ff]/g

/**
 * What stands between “ and ” somebody has typed. It is taken out before the sentence is translated, and put back as it was:
 * an amount, a day or a full stop in it must neither be changed nor cut the sentence.
 */
function aroundTyped(text: string) {
  if (!text.includes('“') || exactly(text) !== null) return part(text, 0)
  const typed: string[] = []
  const rest = text.replace(/“([^“”\u0001]+)”/g, (whole, words: string) => (ownQuotes.has(words) || typed.length > 255 ? whole : `“${String.fromCharCode(HELD + typed.push(words) - 1)}”`))
  return part(rest, 0).replace(held, (sign) => {
    const words = typed[sign.charCodeAt(0) - HELD]
    return small.get(words.toLowerCase()) ?? words
  })
}

/** The sentence in the language of the person. What has no Bangla yet stays as it is. */
export function say(text: string, language: string) {
  if (language !== 'bn') return text
  let answer = said.get(text)
  if (answer === undefined) {
    answer = aroundTyped(text)
    if (said.size > 5000) said.clear()
    said.set(text, answer)
  }
  return answer
}
