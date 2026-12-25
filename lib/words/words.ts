import bangla from '@/messages/pages.bn.json'

/** An element inside a sentence, for example a link. It keeps its place in the translated sentence. */
export const mark = (index: number) => `\u0001${index}\u0002`
export const marks = /\u0001(\d+)\u0002/

type Pattern = { longest: string; test: RegExp; places: number[]; says: string }

const sentences = bangla as Record<string, string>
const said = new Map<string, string>()
let patterns: Pattern[] | null = null

/** "Paid {0} by {1}" finds "Paid 40 by Rafi". The one with the most fixed words comes first. */
function allPatterns() {
  patterns ??= Object.entries(sentences)
    .filter(([english]) => /\{\d\}/.test(english))
    .map(([english, says]) => {
      const fixed = english.split(/\{\d\}/)
      return {
        size: fixed.join('').length,
        longest: fixed.reduce((one, other) => (other.length > one.length ? other : one)),
        test: new RegExp(`^${fixed.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([^]+?)')}$`),
        places: [...english.matchAll(/\{(\d)\}/g)].map((found) => Number(found[1])),
        says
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

/** "Sat 26 Dec, 14:05" */
function dayInBangla(text: string) {
  const words = text.match(/[A-Za-z]+/g)
  return words?.every((word) => word in dayWords) ? text.replace(/[A-Za-z]+/g, (word) => dayWords[word]) : null
}

function inBangla(text: string, depth: number): string {
  if (!/[A-Za-z]/.test(text)) return text
  const known = sentences[text] ?? dayInBangla(text)
  if (known) return known
  if (depth > 3) return text
  for (const pattern of allPatterns()) {
    const found = text.includes(pattern.longest) ? pattern.test.exec(text) : null
    if (found) {
      const values = new Map(pattern.places.map((place, index) => [place, found[index + 1]]))
      return pattern.says.replace(/\{(\d)\}/g, (_, place) => inBangla(values.get(Number(place)) ?? '', depth + 1))
    }
  }
  return text
}

/** The sentence in the language of the person. What has no Bangla yet stays as it is. */
export function say(text: string, language: string) {
  if (language !== 'bn') return text
  let answer = said.get(text)
  if (answer === undefined) {
    const [, before, words, after] = /^(\s*)([^]*?)(\s*)$/.exec(text)!
    answer = before + inBangla(words, 0) + after
    if (said.size > 5000) said.clear()
    said.set(text, answer)
  }
  return answer
}
