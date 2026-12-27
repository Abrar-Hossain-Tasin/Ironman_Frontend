import { create } from 'zustand'
import { ApiError, apiFetch } from '@/lib/api'
import { phoneStorage } from '@/lib/phone'
import { afterAnswer, answerOf, putRight, type Answer, type SavedTap } from '@/lib/taps'
import { newId } from '@/lib/utils'
import type { DoorStop } from '@/types'

const KEY = 'ironman-taps'
const DAY = 24 * 60 * 60 * 1000
/** After that the phone saves the tap and he can go on. The customer waits at the door. */
const PATIENCE = 8000

type TapList = {
  taps: SavedTap[]
  isRead: boolean
}

/** Everything that this phone has not got rid of yet, also of somebody who has signed out. */
export const useTapList = create<TapList>()(() => ({ taps: [], isRead: false }))

let reading: Promise<void> | null = null

export function readTaps() {
  reading ??= (async () => {
    let taps: SavedTap[] = []
    try {
      taps = JSON.parse((await phoneStorage.getItem(KEY)) ?? '[]') as SavedTap[]
    } catch {
      // Nothing readable is there
    }
    useTapList.setState({ taps: taps.filter((tap) => tap.state !== 'sent' || Date.now() - new Date(tap.doneAt).getTime() < DAY), isRead: true })
  })()
  return reading
}

/** First on the phone, then on the screen. */
async function save(change: (taps: SavedTap[]) => SavedTap[]) {
  const taps = change(useTapList.getState().taps)
  useTapList.setState({ taps })
  await phoneStorage.setItem(KEY, JSON.stringify(taps))
}

export const waitingOf = (taps: SavedTap[], userId: string | undefined) => taps.filter((tap) => tap.userId === userId && tap.state === 'waiting')

const outcomes = new Map<string, Answer>()
let sending: Promise<void> | null = null

/** Sends what waits, one after the other, because "here" may not come before "on my way". Stops when there is no internet. */
export function sendWaiting(userId: string) {
  sending ??= (async () => {
    await readTaps()
    for (;;) {
      const [tap] = waitingOf(useTapList.getState().taps, userId)
      if (!tap) return
      const answer = await sendOne(tap)
      await save((taps) => afterAnswer(taps, tap, answer))
      outcomes.set(tap.id, answer)
      if (answer.kind === 'no-internet') return
    }
  })().finally(() => {
    sending = null
  })
  return sending
}

async function sendOne(tap: SavedTap): Promise<Answer> {
  const patience = new AbortController()
  const timer = window.setTimeout(() => patience.abort(), PATIENCE)
  try {
    await apiFetch<DoorStop>(`/delivery/stops/${tap.stopId}/${tap.action}`, {
      method: 'POST',
      signal: patience.signal,
      body: { ...tap.body, tap: { id: tap.id, doneAt: tap.doneAt, sentAt: new Date().toISOString(), late: tap.late } }
    })
    return { kind: 'done' }
  } catch (err) {
    const refused = err instanceof ApiError ? err : null
    return answerOf(refused?.status ?? null, refused?.message ?? '', refused?.isKept ?? false, refused?.rule)
  } finally {
    window.clearTimeout(timer)
  }
}

/**
 * Keeps a tap and sends it.
 *
 * @returns whether the backend has it. False: there is no internet, and the tap waits on the phone
 */
export async function tapNow(tap: SavedTap): Promise<boolean> {
  await readTaps()
  await save((taps) => [...taps, tap])
  const tryNow = async () => {
    await sending // it may have given up a moment ago
    if (!outcomes.has(tap.id)) await sendWaiting(tap.userId)
  }
  await Promise.race([tryNow(), new Promise((resolve) => window.setTimeout(resolve, PATIENCE))])
  const outcome = outcomes.get(tap.id)
  outcomes.delete(tap.id)
  if (outcome?.kind === 'refused') throw new Error(outcome.reason)
  if (outcome?.kind === 'done') return true
  await save((taps) => taps.map((one) => (one.id === tap.id ? { ...one, late: true } : one)))
  return false
}

/**
 * Sends something refused once more, with what he has changed in it.
 *
 * @returns how it stands now. Refused: the new reason is on the list
 */
export async function sendAgain(tap: SavedTap, typed: Record<string, unknown>) {
  const id = newId()
  await save((taps) => taps.map((one) => (one.id === tap.id ? putRight(one, id, typed) : one)))
  await sending // it may be busy with another one
  await sendWaiting(tap.userId)
  return useTapList.getState().taps.find((one) => one.id === id)?.state ?? 'sent'
}

/** The list of the day has come from the backend, with these taps in it. */
export function forgetSent(ids: string[]) {
  return ids.length ? save((taps) => taps.filter((tap) => tap.state !== 'sent' || !ids.includes(tap.id))) : Promise.resolve()
}

/** He has read why it did not work, and the shop knows it. */
export function forgetRefused(id: string) {
  return save((taps) => taps.filter((tap) => tap.id !== id || tap.state === 'waiting'))
}
