/** What somebody has typed and left, as long as the page is open. Nothing of it is kept on the device. */
const typed = new Map<string, unknown>()

export function typedBefore<T>(place: string) {
  return typed.get(place) as T | undefined
}

/** @param what Null: it is saved now, or not needed any more */
export function keepTyped(place: string, what: unknown) {
  if (what === null) typed.delete(place)
  else typed.set(place, what)
}

/** Somebody else can sit down here. */
export function forgetTyped() {
  typed.clear()
}
