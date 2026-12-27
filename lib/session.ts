import { API_URL, ApiError, ask } from '@/lib/api-base'
import type { AuthResponse } from '@/types'

/**
 * How the website shows who it is: with cookies that no script can read, and a security token against forged requests.
 * The app takes session.app.ts instead.
 */
const CSRF_HEADER = 'X-CSRF-Token'
const CSRF_STORAGE_KEY = 'ironman-csrf-token'

let csrfToken: string | null = null
let inFlightCsrf: Promise<string | null> | null = null

export const credentials: RequestCredentials = 'include'

/** The website and the app sign in at different addresses. */
export function signInAddress(path: string) {
  return path
}

/** What the backend needs to renew the sign-in. Here it is in a cookie. */
export async function renewal(): Promise<Record<string, unknown> | null> {
  return null
}

/** Whether the sign-in should be renewed before anything is sent. */
export async function isRunningOut() {
  return false
}

export async function addSignIn(headers: Headers, changesSomething: boolean) {
  if (!changesSomething) return
  const token = await ensureCsrfToken()
  if (token) headers.set(CSRF_HEADER, token)
}

export async function keepSignIn(auth: AuthResponse) {
  setCsrfToken(auth.csrfToken)
}

export async function forgetSignIn() {
  setCsrfToken(null)
}

/** The security token may be too old. With a new one the same request can work. */
export function mayTryAgain() {
  setCsrfToken(null)
  return true
}

/** The backend sends a new security token now and then. */
export function readAnswer(response: Response) {
  const next = response.headers.get(CSRF_HEADER)
  if (next) setCsrfToken(next)
}

function setCsrfToken(token: string | null | undefined) {
  csrfToken = token?.trim() || null
  if (typeof window === 'undefined') return
  try {
    if (csrfToken) {
      window.sessionStorage.setItem(CSRF_STORAGE_KEY, csrfToken)
    } else {
      window.sessionStorage.removeItem(CSRF_STORAGE_KEY)
    }
  } catch {
    // Session storage can be unavailable in strict privacy modes.
  }
}

async function ensureCsrfToken() {
  const stored = readStoredCsrfToken()
  if (stored) return stored
  if (typeof window === 'undefined') return null
  if (inFlightCsrf) return inFlightCsrf

  inFlightCsrf = (async () => {
    const response = await ask(`${API_URL}/auth/csrf`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      credentials
    })
    if (!response.ok) throw new ApiError('The security check failed. Please reload the page.', response.status)
    const data = (await response.json()) as { csrfToken?: string | null }
    const nextToken = data.csrfToken ?? response.headers.get(CSRF_HEADER)
    setCsrfToken(nextToken)
    return nextToken ?? null
  })().finally(() => {
    inFlightCsrf = null
  })

  return inFlightCsrf
}

function readStoredCsrfToken() {
  if (csrfToken) return csrfToken
  if (typeof window === 'undefined') return null
  try {
    csrfToken = window.sessionStorage.getItem(CSRF_STORAGE_KEY)
  } catch {
    csrfToken = null
  }
  return csrfToken
}
