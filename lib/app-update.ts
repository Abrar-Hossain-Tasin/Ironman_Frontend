import { create } from 'zustand'
import { ask, read, TOO_OLD } from '@/lib/api-base'
import { isNewer, isQuiet, versionIn } from '@/lib/app-release'
import { recall, remember } from '@/lib/memory'

const LATER = 'ironman-update-later'
/** Whoever keeps the app open all day hears of a new version the same day. */
const EVERY = 3_600_000

/** Empty in the app from Google Play: there Google brings the new version, and forbids any other way. */
const site = process.env.NEXT_PUBLIC_SITE_URL ?? ''
export const isFromWebsite = site !== ''
export const appVersion = process.env.NEXT_PUBLIC_APP_VERSION ?? '0.0.0'
/** On the website, in the browser of the phone. An app may not simply put another one in its place. */
export const updatePage = isFromWebsite ? `${site}/app` : 'https://play.google.com/store/apps/details?id=com.ironmanlaundry.app'
export const releaseFile = `${site}/ironman.json`

type Update = {
  /** The version on the website, if it is newer than this one. */
  newest: string | null
  /** The backend does not work with this version any more. */
  isNeeded: boolean
  isLater: boolean
}

export const useAppUpdate = create<Update>(() => ({ newest: null, isNeeded: false, isLater: false }))

let checkedAt = 0

async function check() {
  if (!isFromWebsite || Date.now() - checkedAt < EVERY) return
  const before = checkedAt
  checkedAt = Date.now()
  try {
    const answer = await ask(releaseFile, { cache: 'no-store' })
    const version = answer.ok ? versionIn(await read(answer.json())) : null
    const newest = version && isNewer(version, appVersion) ? version : null
    useAppUpdate.setState({ newest, isLater: isQuiet(recall(LATER), newest, Date.now()) })
  } catch {
    checkedAt = before // No internet. The next look at the app asks again
  }
}

/** Only the app calls it: when it opens, and when somebody comes back to it. */
export function watchForUpdate(): () => void {
  const look = () => {
    if (document.visibilityState === 'visible') void check()
  }
  const refused = () => useAppUpdate.setState({ isNeeded: true })
  look()
  document.addEventListener('visibilitychange', look)
  window.addEventListener(TOO_OLD, refused)
  return () => {
    document.removeEventListener('visibilitychange', look)
    window.removeEventListener(TOO_OLD, refused)
  }
}

export function updateLater() {
  remember(LATER, `${useAppUpdate.getState().newest ?? ''} ${Date.now()}`)
  useAppUpdate.setState({ isLater: true })
}
