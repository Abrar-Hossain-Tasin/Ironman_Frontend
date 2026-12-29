import { recall, remember } from '../memory'
import { learnNames } from './words'

const KEPT = 'ironman-names'
const listeners = new Set<() => void>()
let version = 0

export const namesLearned = () => version

export function whenNamesChange(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** Everything on the page says its words once more. */
export function wordsChanged() {
  version++
  listeners.forEach((listener) => listener())
}

function learn(names: [string, string][]) {
  learnNames(names)
  wordsChanged()
}

/** Bangla names of clothes, work, areas and what can be seen on a piece. The phone keeps them, so they are there without internet too. */
export function keepNames(names: [string, string][]) {
  const text = JSON.stringify(names)
  if (recall(KEPT) === text) return
  remember(KEPT, text)
  learn(names)
}

export function readKeptNames() {
  try {
    const names = JSON.parse(recall(KEPT) ?? '[]')
    if (names.length) learn(names)
  } catch {
    // Not readable. The next answer of the backend takes its place
  }
}
