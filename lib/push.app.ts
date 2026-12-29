import { PushNotifications } from '@capacitor/push-notifications'
import { apiFetch } from '@/lib/api'
import { homeOf } from '@/lib/menu'
import { messagePage } from '@/lib/message-page'
import { markRead } from '@/lib/messages'
import type { MessageKind, UserSummary } from '@/types'

/** True if the app was built with the file google-services.json of the shop's Firebase project. */
const isReady = process.env.NEXT_PUBLIC_PUSH === 'true'

/**
 * Asks once whether messages may ring, and tells the backend the address of this phone. Whoever says no still finds
 * everything at the bell.
 */
export async function askForMessages(user: UserSummary, open: (page: string) => void): Promise<void> {
  if (!isReady) return
  await PushNotifications.removeAllListeners()
  await PushNotifications.addListener('registration', ({ value }) => {
    apiFetch('/users/me/push-token', { method: 'POST', body: { token: value } }).catch(() => {}) // again at the next start
  })
  await PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
    const { id, ...message } = (notification.data ?? {}) as { id?: string; kind?: MessageKind; order?: string; piece?: string }
    const page = messagePage(message, user)
    // Without a page of its own the message is shown at the bell, which marks it as read too
    if (page && id) markRead(id).catch(() => {})
    open(page ?? (id ? `/notifications?open=${id}` : homeOf(user)))
  })
  await PushNotifications.createChannel({ id: 'messages', name: 'Messages', description: 'Pickup, return, payments and questions', importance: 4 })
  await switchOnMessages()
}

/** Null: there is nothing to switch, because the shop has no Firebase project yet. */
export async function messagesOnPhone(): Promise<'on' | 'off' | null> {
  if (!isReady) return null
  return (await PushNotifications.checkPermissions()).receive === 'granted' ? 'on' : 'off'
}

/** Android asks only until somebody has said no. */
export async function switchOnMessages(): Promise<boolean> {
  const answer = await PushNotifications.requestPermissions()
  if (answer.receive !== 'granted') return false
  await PushNotifications.register()
  return true
}
