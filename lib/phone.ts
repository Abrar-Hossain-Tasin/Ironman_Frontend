import { fromHomeScreen } from '@/lib/home-screen'
import { toast } from '@/lib/toast'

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

/** A browser puts it into its downloads. */
export async function saveFile(content: Blob, name: string): Promise<void> {
  const file = new File([content], name, { type: content.type })
  if (fromHomeScreen() && navigator.canShare?.({ files: [file] })) return shareFile(file)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(content)
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}

/**
 * From the Home Screen of an iPhone there is no browser around the page, and a download would fill the screen without a
 * way back (https://bugs.webkit.org/show_bug.cgi?id=290847). The share menu keeps the file or sends it, and closes again.
 */
async function shareFile(file: File): Promise<void> {
  try {
    await navigator.share({ files: [file] })
  } catch (err) {
    const why = err instanceof DOMException ? err.name : ''
    // The iPhone opens the menu only within five seconds of a tap. The file took longer, but now it is here
    if (why === 'NotAllowedError') toast.ready('Your file is ready.', 'Open the file', () => void shareFile(file))
    // The person closed the menu without choosing anything
    else if (why !== 'AbortError') throw err
  }
}

/** Android has a back button. A browser has its own. */
export const listenToBackButton: (isAtHome: () => boolean) => () => void = () => () => {}
