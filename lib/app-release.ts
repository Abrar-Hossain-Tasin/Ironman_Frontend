/** Which version of the Android app lies on the website: ironman.json, written together with ironman.apk. The Android side reads it too, see Release.java. */
const VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/

/** @returns null, if the answer is something else, for example the sign-in page of a public Wi-Fi */
export function versionIn(answer: unknown): string | null {
  const version = answer && typeof answer === 'object' && 'version' in answer ? answer.version : null
  return typeof version === 'string' && VERSION.test(version) ? version : null
}

/** By numbers: 0.10.0 is newer than 0.9.0. */
export function isNewer(one: string, than: string): boolean {
  const [a, b] = [one, than].map((version) => version.split('.').map(Number))
  const at = a.findIndex((number, index) => number !== (b[index] ?? 0))
  return at >= 0 && a[at] > (b[at] ?? 0)
}

/** After "Later" the app is quiet about this version for a day. The next version is told at once. */
export function isQuiet(later: string | null, version: string | null, now: number): boolean {
  const [about, since] = later?.split(' ') ?? []
  return about === (version ?? '') && now - Number(since) < 24 * 3_600_000 && now >= Number(since)
}
