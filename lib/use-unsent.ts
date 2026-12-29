'use client'

import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { useAuthStore } from '@/lib/auth-store'
import { unsent, type Unsent, type UnsentWords } from '@/lib/unsent'
import type { ShopOrder } from '@/types'

const none: Unsent[] = []

/** Everything about pieces that this person has not sent yet. */
export function useUnsentList() {
  const me = useAuthStore((state) => state.user?.id)
  const all = useSyncExternalStore(unsent.subscribe, unsent.now, () => none)
  useEffect(() => void unsent.load(), [])
  return useMemo(() => all.filter((one) => one.userId === me), [all, me])
}

/** The same for one piece, and the way to keep it. */
export function useUnsent(pieceId: string, name: string, order: ShopOrder) {
  const me = useAuthStore((state) => state.user?.id) ?? ''
  const kept = useUnsentList().find((one) => one.pieceId === pieceId)
  return { kept, keep: (words: UnsentWords) => unsent.keep({ userId: me, pieceId, name, order }, words) }
}
