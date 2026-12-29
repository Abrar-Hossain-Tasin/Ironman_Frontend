import { wordsChanged } from './names'
import { learnSentences } from './words'

let isHere = false
let asked: Promise<void> | null = null

export const officeWordsHere = () => isHere

/** The Bangla of the pages for the shop and the office. A visitor and a customer never load it. */
export function loadOfficeWords() {
  asked ??= import('@/messages/office.bn.json').then(
    (file) => {
      learnSentences(file.default)
      isHere = true
      wordsChanged()
    },
    (error) => {
      asked = null // without internet. The next try asks again
      throw error
    }
  )
  return asked
}
