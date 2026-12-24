'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError, apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { addDays, today } from '@/lib/days'
import { savedDay, saveDay } from '@/lib/my-day'
import { forgetSent, useTapList } from '@/lib/tap-list'
import { withTaps } from '@/lib/taps'
import type { MyDayResponse } from '@/types'

type Shown = { day: string; list: MyDayResponse; savedAt: string | null }

const EVENING = 18

const loadDay = (day: string) => apiFetch<MyDayResponse>(`/delivery/stops?day=${day}`)

/**
 * The visits of a day. First what this phone knows, then what the backend says. What was tapped and is not in that list
 * yet, is added, so that the page never jumps back.
 */
export function useMyDay(day: string) {
  const userId = useAuthStore((state) => state.user?.id) ?? null
  const taps = useTapList((state) => state.taps)
  const [shown, setShown] = useState<Shown | null>(null)
  const [error, setError] = useState<string | null>(null)
  const hasTomorrow = useRef(false)
  const wanted = useRef(day)

  const load = useCallback(async () => {
    if (!userId) return
    const sent = useTapList.getState().taps.filter((tap) => tap.userId === userId && tap.state === 'sent').map((tap) => tap.id)
    try {
      const list = await loadDay(day)
      await saveDay(userId, day, list)
      if (wanted.current !== day) return
      setShown({ day, list, savedAt: null })
      setError(null)
      if (day !== today()) return
      await forgetSent(sent)
      // From the evening on he can take tomorrow's list home, where there may be no internet
      if (new Date().getHours() >= EVENING && !hasTomorrow.current) {
        const tomorrow = addDays(day, 1)
        await saveDay(userId, tomorrow, await loadDay(tomorrow))
        hasTomorrow.current = true
      }
    } catch (err) {
      const isOffline = !(err instanceof ApiError) || err.status >= 500
      const copy = isOffline ? await savedDay(userId, day) : null
      if (wanted.current !== day) return
      if (copy) setShown({ day, ...copy })
      setError(isOffline ? 'No internet. This list is not on your phone yet.' : err.message)
    }
  }, [day, userId])

  useEffect(() => {
    wanted.current = day
    let isOver = false
    if (userId) {
      void savedDay(userId, day).then((copy) => {
        // Only until the backend has answered
        if (copy && !isOver) setShown((now) => (now?.day === day ? now : { day, list: copy.list, savedAt: null }))
      })
    }
    void load()
    return () => {
      isOver = true
    }
  }, [day, load, userId])

  // Something was sent in the background
  const sentCount = taps.filter((tap) => tap.userId === userId && tap.state === 'sent').length
  useEffect(() => {
    if (sentCount) void load()
  }, [sentCount, load])

  const current = shown?.day === day ? shown : null
  const list = useMemo(() => current && withTaps(current.list, taps.filter((tap) => tap.userId === userId)), [current, taps, userId])
  return { list, savedAt: current?.savedAt ?? null, error, load }
}
