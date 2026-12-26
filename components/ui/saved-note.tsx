import { clockText, momentText, today } from '@/lib/days'

/** Stands over everything that comes from the phone and not from the shop. */
export function SavedNote({ savedAt }: { savedAt: string | null }) {
  if (!savedAt) return null
  const isFromToday = new Date(savedAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }) === today()
  return <p className="note-warn mb-4 font-bold">You are offline. This information is from {isFromToday ? clockText(savedAt) : momentText(savedAt)}.</p>
}
