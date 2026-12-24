import { clockText, momentText, today } from '@/lib/days'

/** Stands over everything that comes from the phone and not from the shop. */
export function SavedNote({ savedAt }: { savedAt: string | null }) {
  if (!savedAt) return null
  const isFromToday = new Date(savedAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }) === today()
  return <p className="mb-4 rounded-lg bg-yellow-50 px-3 py-2 font-semibold text-ironman-navy">No internet. This is from {isFromToday ? clockText(savedAt) : momentText(savedAt)}.</p>
}
