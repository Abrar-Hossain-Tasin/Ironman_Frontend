import { SecureStorage } from '@aparajita/capacitor-secure-storage'
import { onTheWay } from '@/lib/on-the-way'
import type { AuthResponse } from '@/types'

/**
 * How the app shows who it is: with a short token that is only in the memory, and a long one in the phone's secure
 * storage. No cookies, so nothing has to be done against forged requests.
 */
const KEY = 'ironman-sign-in'
const MINUTE = 60_000

let short: { token: string; goodUntil: number } | null = null
/** Undefined: not read yet. */
let long: string | null | undefined

export const credentials: RequestCredentials = 'omit'

export function signInAddress(path: string) {
  return /^\/auth\/(login|register|refresh|logout)$/.test(path) ? path.replace('/auth/', '/auth/app/') : path
}

export async function renewal(): Promise<Record<string, unknown> | null> {
  return { refreshToken: await readLong() }
}

/** Asked before a request, so that on slow internet nothing is sent twice. */
export async function isRunningOut() {
  return (!short || short.goodUntil < Date.now()) && Boolean(await readLong())
}

export async function addSignIn(headers: Headers, _changesSomething: boolean) {
  headers.set('X-App-Version', process.env.NEXT_PUBLIC_APP_VERSION ?? '0')
  if (short) headers.set('Authorization', `Bearer ${short.token}`)
}

export async function keepSignIn(auth: AuthResponse) {
  if (!auth.accessToken || !auth.refreshToken) return
  short = { token: auth.accessToken, goodUntil: Date.now() + ((auth.minutes ?? 15) - 1) * MINUTE }
  long = auth.refreshToken
  await SecureStorage.setItem(KEY, long)
}

export async function forgetSignIn() {
  short = null
  long = null
  void onTheWay.end().catch(() => {}) // nobody is followed after signing out
  await SecureStorage.removeItem(KEY).catch(() => {})
}

/** There is no security token that could be too old. */
export function mayTryAgain() {
  return false
}

export function readAnswer(_response: Response) {}

async function readLong() {
  if (long === undefined) {
    // A phone that lost its keys, for example after a repair, needs a new sign-in
    long = await SecureStorage.getItem(KEY).catch(() => null)
  }
  return long
}
