import { addDays, today } from '@/lib/days'
import { forgetCopy, readCopy, saveCopy } from '@/lib/saved-copy'
import type { MyDayResponse } from '@/types'
import type { MyCashResponse } from '@/types/money'

/** Names and addresses of customers stay on the phone only for these two days, and never after signing out. */
const NAME = 'my-days'
const CASH = 'my-cash'

type Days = Record<string, { list: MyDayResponse; savedAt: string }>

async function read(userId: string): Promise<Days> {
  const all = (await readCopy<Days>(NAME, userId))?.value ?? {}
  return Object.fromEntries(Object.entries(all).filter(([day]) => day === today() || day === addDays(today(), 1)))
}

export async function savedDay(userId: string, day: string) {
  return (await read(userId))[day] ?? null
}

export async function saveDay(userId: string, day: string, list: MyDayResponse) {
  await saveCopy(NAME, { ...(await read(userId)), [day]: { list, savedAt: new Date().toISOString() } }, userId)
}

export const savedCash = (userId: string) => readCopy<MyCashResponse>(CASH, userId)

export const saveCash = (userId: string, mine: MyCashResponse) => saveCopy(CASH, mine, userId)

export const forgetDays = () => Promise.all([forgetCopy(NAME), forgetCopy(CASH)])
