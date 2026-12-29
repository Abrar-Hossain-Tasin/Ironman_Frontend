import type { Place } from '@/lib/places'
import texts from '@/messages/policies.json'

/** The policies as the system brings them, in both languages. The office can write its own on the page "Name and texts". */
export type PolicyName = keyof typeof texts
export const standardPolicies: Record<PolicyName, { en: string; bn: string }> = texts

/** Of the standard texts. An own text has the day on which it was saved. The privacy policy changed with the following of the delivery men. */
export const standardSince: Record<PolicyName, string> = { terms: '2026-12-27', privacy: '2026-12-28', refund: '2026-12-27' }

export const policyTitles: Record<PolicyName, string> = { terms: 'Terms of Service', privacy: 'Privacy Policy', refund: 'Refund Policy' }

/** Written into the text by the page, from the settings. So no policy promises something else than the shop does. */
export const policyPlaces: Place[] = [
  { kept: 'report hours', name: 'hours to report a problem' },
  { kept: 'answer hours', name: 'hours for our answer' },
  { kept: 'search hours', name: 'hours to look for a missing item' },
  { kept: 'wait minutes', name: 'minutes to wait at the door' },
  { kept: 'refund days', name: 'days until a refund' },
  { kept: 'loss limit', name: 'limit for a lost item' },
  { kept: 'third visit price', name: 'price of a third visit' },
  { kept: 'third visit rule', name: 'rule for a third visit' },
  { kept: 'stop rule', name: 'rule for the cost of cancelling' },
  { kept: 'delivery rule', name: 'price of pickup and return' },
  { kept: 'same day rule', name: 'rule for the same day' }
]

/** Rules that are a paragraph of their own, and stay away while the shop does not offer the thing. */
export const wholeRules = ['delivery rule', 'same day rule']

/** "## 1. Payment" begins a section, every other line is a paragraph. */
export function sectionsOf(text: string) {
  const sections: { title: string; paragraphs: string[] }[] = []
  for (const line of text.split('\n').map((one) => one.trim()).filter(Boolean)) {
    if (line.startsWith('## ')) sections.push({ title: line.slice(3).trim(), paragraphs: [] })
    else {
      if (!sections.length) sections.push({ title: '', paragraphs: [] })
      sections[sections.length - 1].paragraphs.push(line)
    }
  }
  return sections
}
