import { useSyncExternalStore } from 'react'
import { isOwnPage, pageWithWish } from '@/lib/own-page'
import { isApp } from '@/lib/phone'

/** Where somebody wanted to go before the sign-in. */
export function wantedPage() {
  const next = new URLSearchParams(window.location.search).get('next')
  return next && isOwnPage(next) ? next : null
}

/**
 * The first page after a sign-in. On the website the browser loads it afresh: Next.js still remembers that the pages behind
 * the sign-in led to the sign-in, and would show the same form once more. It takes the place of the form, so "Back" never leads to it.
 */
export function goOnSignedIn(router: { replace: (href: string) => void }, href: string) {
  if (isApp) router.replace(href)
  else window.location.replace(href)
}

/** The server of the website lets somebody in only with this cookie. Without it the way on would lead back to the sign-in, again and again. */
export const mayGoOn = () => isApp || document.cookie.includes('ironman_session=')

/** The page that is open now. */
export const thisPage = (pathname: string) => pageWithWish(pathname, window.location.search)

const never = () => () => {}

/** The same as a value for a page. Null while the server draws it. */
export const useWantedPage = () => useSyncExternalStore(never, wantedPage, () => null)

/** Another page of the sign-in, which then leads to the same place. */
export const withWish = (href: string, wanted: string | null) => (wanted ? `${href}?next=${encodeURIComponent(wanted).replaceAll('%2F', '/')}` : href)
