import { apiFetch } from '@/lib/api'

const listeners = new Set<() => void>()

/** For the bell: it counts again as soon as something was read. */
export function whenRead(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** One message, or all of them. */
export async function markRead(id?: string) {
  await apiFetch(id ? `/notifications/${id}/read` : '/notifications/read-all', { method: 'PUT' })
  listeners.forEach((listener) => listener())
}
