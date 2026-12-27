import { useSyncExternalStore } from 'react'
import { isOwnPage, pageWithWish } from '@/lib/own-page'

/** Where somebody wanted to go before the sign-in. */
export function wantedPage() {
  const next = new URLSearchParams(window.location.search).get('next')
  return next && isOwnPage(next) ? next : null
}

/** The page that is open now. */
export const thisPage = (pathname: string) => pageWithWish(pathname, window.location.search)

const never = () => () => {}

/** The same as a value for a page. Null while the server draws it. */
export const useWantedPage = () => useSyncExternalStore(never, wantedPage, () => null)

/** Another page of the sign-in, which then leads to the same place. */
export const withWish = (href: string, wanted: string | null) => (wanted ? `${href}?next=${encodeURIComponent(wanted).replaceAll('%2F', '/')}` : href)
