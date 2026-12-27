import { App } from '@capacitor/app'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Preferences } from '@capacitor/preferences'
import { Share } from '@capacitor/share'
import type { PhoneStorage } from './phone'

export const isApp: boolean = true

/** The app's own storage. Android may clear what a page keeps in localStorage, but not this. */
export const phoneStorage: PhoneStorage = {
  getItem: async (key) => (await Preferences.get({ key })).value,
  setItem: (key, value) => Preferences.set({ key, value }),
  removeItem: (key) => Preferences.remove({ key })
}

/** Android asks what to do with the file: open, keep or send it. */
export async function saveFile(content: Blob, name: string): Promise<void> {
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(new Error('The file could not be saved.'))
    reader.readAsDataURL(content)
  })
  const { uri } = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache })
  try {
    await Share.share({ title: name, files: [uri] })
  } catch {
    // The person closed the list without choosing anything
  }
}

/** Back closes an open box first. On the first page of the person it closes the app, and does not go back to the sign-in. */
export function listenToBackButton(isAtHome: () => boolean): () => void {
  const listener = App.addListener('backButton', ({ canGoBack }) => {
    const box = [...document.querySelectorAll('[aria-modal="true"]')].at(-1)
    if (box) box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    else if (canGoBack && !isAtHome()) window.history.back()
    else void App.exitApp()
  })
  return () => void listener.then((handle) => handle.remove())
}
