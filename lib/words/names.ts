import { learnNames } from './words'

const KEPT = 'ironman-names'
const listeners = new Set<() => void>()
let version = 0

export const namesLearned = () => version

export function whenNamesChange(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

function learn(names: [string, string][]) {
  learnNames(names)
  version++
  listeners.forEach((listener) => listener())
}

/** Bangla names of clothes, work and areas. The phone keeps them, so they are there without internet too. */
export function keepNames(names: [string, string][]) {
  const text = JSON.stringify(names)
  if (localStorage.getItem(KEPT) === text) return
  localStorage.setItem(KEPT, text)
  learn(names)
}

export function readKeptNames() {
  try {
    const names = JSON.parse(localStorage.getItem(KEPT) ?? '[]')
    if (names.length) learn(names)
  } catch {
    localStorage.removeItem(KEPT)
  }
}
