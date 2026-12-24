/**
 * What the Android app can do and a browser cannot. This is the browser's side; the app takes phone.app.ts instead
 * (see next.config.mjs).
 */
export const isApp: boolean = false

export type PhoneStorage = {
  getItem: (key: string) => Promise<string | null> | string | null
  setItem: (key: string, value: string) => Promise<void> | void
  removeItem: (key: string) => Promise<void> | void
}

/** Things that must stay on this phone or browser. */
export const phoneStorage: PhoneStorage = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
  removeItem: (key) => localStorage.removeItem(key)
}

export async function saveFile(content: Blob, name: string): Promise<void> {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(content)
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}

/** Android has a back button. A browser has its own. */
export function listenToBackButton(): () => void {
  return () => {}
}
