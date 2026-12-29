import { API_URL, ApiError, ask, hadNoAnswer, read } from '@/lib/api-base'
import { addSignIn, credentials, isRunningOut, mayTryAgain, readAnswer, renewal, signInAddress } from '@/lib/session'
import type { AuthResponse } from '@/types'

export { ApiError, hadNoAnswer }

type ApiOptions = Omit<RequestInit, 'body'> & {
  /**
   * Kept for existing callers while auth migrates to httpOnly cookies.
   * The value is intentionally ignored and never sent as a bearer token.
   */
  token?: string | null
  body?: BodyInit | Record<string, unknown> | null
  /** When true, skip the silent-refresh retry on 401. Used internally to avoid loops. */
  skipRefresh?: boolean
  /** A photo or a paper that is loaded. It may take longer. */
  isFile?: boolean
  /** Used internally: this is already the second try. */
  isSecondTry?: boolean
}

type RefreshContext = {
  onRefreshed: (auth: AuthResponse) => Promise<void>
  onAuthLost: () => void
}

let refreshCtx: RefreshContext | null = null
let inFlightRefresh: Promise<AuthResponse | null> | null = null

export function configureAuthRefresh(ctx: RefreshContext) {
  refreshCtx = ctx
}

async function attemptRefresh(): Promise<AuthResponse | null> {
  if (!refreshCtx) return null
  if (inFlightRefresh) return inFlightRefresh

  inFlightRefresh = (async () => {
    try {
      const next = await apiFetch<AuthResponse>('/auth/refresh', {
        method: 'POST',
        body: await renewal(),
        skipRefresh: true
      })
      await refreshCtx?.onRefreshed(next)
      return next
    } catch (error) {
      // Only an answer of the server ends the sign-in. Without internet it is still good.
      if (!(error instanceof ApiError) || error.status !== 401) throw error
      refreshCtx?.onAuthLost()
      return null
    } finally {
      inFlightRefresh = null
    }
  })()
  return inFlightRefresh
}

export async function apiFetch<T>(path: string, init?: ApiOptions): Promise<T> {
  const response = await apiRequest(path, init)
  if (response.status === 204) {
    return undefined as T
  }
  return read<T>(response.json())
}

/** A file of the backend, for example a receipt. */
export async function loadFile(path: string): Promise<Blob> {
  const response = await apiRequest(path, { headers: { Accept: '*/*' }, isFile: true })
  return read(response.blob())
}

/** An answer that comes in pieces, for as long as somebody listens. */
export function openStream(path: string, signal: AbortSignal): Promise<Response> {
  return apiRequest(path, { headers: { Accept: 'text/event-stream' }, signal })
}

async function apiRequest(path: string, init?: ApiOptions): Promise<Response> {
  const changesSomething = isUnsafeMethod((init?.method ?? 'GET').toUpperCase())
  const mayRenew = !init?.skipRefresh && !isPublicAuthPath(path)
  if (mayRenew && (await isRunningOut())) await attemptRefresh()

  const headers = new Headers(init?.headers)
  headers.set('Accept', headers.get('Accept') ?? 'application/json')
  await addSignIn(headers, changesSomething)

  const body = normalizeBody(init?.body, headers)

  const response = await ask(`${API_URL}${signInAddress(path)}`, {
    ...init,
    headers,
    body,
    cache: 'no-store',
    credentials
  }, init?.isFile || body instanceof FormData || body instanceof Blob)
  readAnswer(response)

  if (response.status === 403 && changesSomething && !init?.isSecondTry && mayTryAgain()) {
    return apiRequest(path, { ...init, isSecondTry: true })
  }

  if (response.status === 401 && mayRenew) {
    const next = await attemptRefresh()
    if (next) {
      return apiRequest(path, { ...init, skipRefresh: true })
    }
  }

  if (!response.ok) {
    let detail = response.status === 401 ? 'You are signed out. Please sign in again. If that does not work, please call the office.' : `The request failed: ${response.status}`
    let isKept = false
    let rule: string | null = null
    const resClone = response.clone()
    try {
      const problem = await response.json()
      detail = problem.detail ?? problem.title ?? problem.message ?? detail
      isKept = problem.kept === true
      rule = problem.rule ?? null
    } catch {
      detail = (await resClone.text()) || detail
    }
    throw new ApiError(detail, response.status, detail, isKept, rule)
  }

  return response
}

export const endpoints = {
  categories: '/services/categories',
  clothingTypes: '/services/clothing-types',
  pricing: '/services/pricing',
  areas: '/services/areas',
  /** The name, the look and the own texts of the shop. */
  shop: '/services/shop',
  policy: (name: string) => `/services/policies/${name}`,
  /** What the delivery costs, and how to reach and to pay the shop. */
  shopNumbers: '/services/numbers',
  /** The slides at the top of the landing page, and the news of today. */
  landing: '/services/landing',
  /** The next days with their times and the room that is left. */
  days: (from?: string, count = 14) => `/services/slots?days=${count}${from ? `&from=${from}` : ''}`,
  adminPricing: '/admin/pricing',
  adminPricingHistory: '/admin/pricing/history',
  adminEndPrice: (id: string) => `/admin/pricing/${id}/end`,
  tracking: (orderNumber: string, lastDigits: string) =>
    `/tracking/${encodeURIComponent(orderNumber)}?phone=${encodeURIComponent(lastDigits)}`
}

function normalizeBody(
  rawBody: ApiOptions['body'] | undefined,
  headers: Headers
): BodyInit | null | undefined {
  if (rawBody == null) return rawBody as null | undefined
  if (isJsonPayload(rawBody)) {
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
    return JSON.stringify(rawBody)
  }
  return rawBody as BodyInit
}

function isJsonPayload(body: ApiOptions['body']): body is Record<string, unknown> {
  return Boolean(
    body
      && typeof body === 'object'
      && !(body instanceof FormData)
      && !(body instanceof Blob)
      && !(body instanceof URLSearchParams)
      && !(body instanceof ArrayBuffer)
      && !(ArrayBuffer.isView(body))
  )
}

function isUnsafeMethod(method: string) {
  return method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS' && method !== 'TRACE'
}

function isPublicAuthPath(path: string) {
  return [
    '/auth/csrf',
    '/auth/login',
    '/auth/phone-code',
    '/auth/register',
    '/auth/forgot-password',
    '/auth/reset-password'
  ].includes(path)
}
