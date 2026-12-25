const CHANGED = 'ironman-language'

/** Bangla, unless somebody has chosen English. */
export function languageNow(): 'en' | 'bn' {
  return document.cookie.includes('IRONMAN_LOCALE=en') ? 'en' : 'bn'
}

/** The website's server reads the cookie, the app listens to the event. */
export function chooseLanguage(language: 'en' | 'bn') {
  document.cookie = `IRONMAN_LOCALE=${language}; path=/; max-age=31536000; SameSite=Lax`
  window.dispatchEvent(new Event(CHANGED))
}

export function whenLanguageChanges(listener: () => void) {
  window.addEventListener(CHANGED, listener)
  return () => window.removeEventListener(CHANGED, listener)
}
