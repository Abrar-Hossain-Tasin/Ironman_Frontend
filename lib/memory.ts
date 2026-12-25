/**
 * What this browser remembers for the person in front of it. It can be switched off or full: then nothing is remembered,
 * and every page works all the same.
 */
export function recall(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Switched off or full
  }
}
