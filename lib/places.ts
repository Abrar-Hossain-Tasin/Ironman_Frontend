import { say } from '@/lib/words/words'

/**
 * A text that the office writes has places in it where the system puts something in: the order number, the hours from the settings.
 * Kept they are "{0}" or "{report hours}". The office sees them by their name, in its own language: "{order number}".
 */
export type Place = { kept: string; name: string }

const shownAs = (place: Place, language: string) => `{${say(place.name, language)}}`

export const forTheEditor = (text: string, places: Place[], language: string) => places.reduce((all, place) => all.replaceAll(`{${place.kept}}`, shownAs(place, language)), text)

export const toKeep = (text: string, places: Place[], language: string) => places.reduce((all, place) => all.replaceAll(shownAs(place, language), `{${place.kept}}`), text)

/** What stands in brackets, but is no place. Somebody has typed into it. */
export function brokenPlaces(kept: string, places: Place[]) {
  const rest = places.reduce((all, place) => all.replaceAll(`{${place.kept}}`, ''), kept)
  return /[{}]/.test(rest)
}

/** The names of the places that this text has lost. */
export const missingPlaces = (kept: string, places: Place[]) => places.filter((place) => !kept.includes(`{${place.kept}}`))
