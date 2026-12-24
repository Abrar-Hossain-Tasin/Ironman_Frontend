import type { UserSummary } from '@/types'

/** Messages that ring on the phone. Only the app has them, see push.app.ts. */
export async function askForMessages(_user: UserSummary, _open: (page: string) => void): Promise<void> {}

/** Null: there is nothing to switch. */
export async function messagesOnPhone(): Promise<'on' | 'off' | null> {
  return null
}

export async function switchOnMessages(): Promise<boolean> {
  return false
}
