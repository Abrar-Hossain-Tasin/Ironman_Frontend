import { ApiError, apiFetch } from '@/lib/api'
import { phoneStorage } from '@/lib/phone'

type Copy<T> = { value: T; savedAt: string; userId: string | null }

const keyOf = (name: string) => `ironman-copy-${name}`

/** What was loaded the last time, for a person who is still the same. */
export async function readCopy<T>(name: string, userId: string | null = null): Promise<Copy<T> | null> {
  try {
    const copy = JSON.parse((await phoneStorage.getItem(keyOf(name))) ?? 'null') as Copy<T> | null
    return copy && copy.userId === userId ? copy : null
  } catch {
    return null
  }
}

export async function saveCopy<T>(name: string, value: T, userId: string | null = null) {
  try {
    await phoneStorage.setItem(keyOf(name), JSON.stringify({ value, savedAt: new Date().toISOString(), userId } satisfies Copy<T>))
  } catch {
    // Without storage it works as long as there is internet
  }
}

export async function forgetCopy(name: string) {
  try {
    await phoneStorage.removeItem(keyOf(name))
  } catch {
    // Nothing was saved
  }
}

/** Prices and phone numbers: from the backend, and without internet from this phone. */
export async function loadWithCopy<T>(path: string): Promise<T> {
  try {
    const value = await apiFetch<T>(path)
    void saveCopy(path, value)
    return value
  } catch (err) {
    const copy = err instanceof ApiError && err.status < 500 ? null : await readCopy<T>(path)
    if (copy) return copy.value
    throw err
  }
}
