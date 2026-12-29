'use client'

import { App } from '@capacitor/app'
import { useEffect } from 'react'
import { apiFetch } from '@/lib/api'
import { API_URL } from '@/lib/api-base'
import { LOOK_EVERY, useFollowStore, type FollowRule } from '@/lib/follow'
import { languageNow } from '@/lib/language'
import { DAY, onTheWay } from '@/lib/on-the-way'
import { say } from '@/lib/words/words'

/** Every page begins it again, but the shop is not asked for each of them. */
const NOT_BEFORE = 60_000
let lookedAt = 0
let lookedFor: string | null = null
let isLooking = false

/**
 * During the working hours the shop knows where a delivery man is, if the owner wants that. He has no switch for it, only
 * Android itself asks once. It goes on with the screen off and with every page closed, until the shop says that it is over.
 */
export function useFollow(userId: string) {
  useEffect(() => {
    if (lookedFor !== userId) {
      // Somebody else has signed in on this phone
      lookedFor = userId
      lookedAt = 0
      useFollowStore.setState({ rule: null, active: false, sharing: 'off' })
    }
    const changes = onTheWay.addListener('changed', (way) => {
      if (way.order === DAY) useFollowStore.setState({ active: true, sharing: way.sharing })
      else if (!way.order) useFollowStore.setState({ active: false, sharing: 'off' })
    })
    // After 9 in the morning, or when he comes back from the settings of the phone
    const back = App.addListener('resume', () => void look(true))
    const timer = window.setInterval(() => void look(true), LOOK_EVERY)
    void look(false)
    return () => {
      window.clearInterval(timer)
      void changes.then((listener) => listener.remove())
      void back.then((listener) => listener.remove())
    }
  }, [userId])
}

async function look(isAgain: boolean) {
  if (isLooking || (!isAgain && Date.now() < lookedAt + NOT_BEFORE)) return
  isLooking = true
  try {
    const rule = await apiFetch<FollowRule>('/delivery/location/day-key', { method: 'POST' })
    lookedAt = Date.now()
    useFollowStore.setState({ rule })
    const now = await onTheWay.now()
    if (rule.key && rule.stopAt) await follow(rule.key, rule.stopAt, now)
    else if (now.order === DAY && !rule.following) await onTheWay.end()
  } catch {
    // No internet. What Android does already goes on
  } finally {
    isLooking = false
  }
}

async function follow(key: string, stopAt: string, now: Awaited<ReturnType<typeof onTheWay.now>>) {
  if (now.order === DAY && now.hasKey && now.isAllowed) {
    useFollowStore.setState({ active: true, sharing: now.sharing })
    return
  }
  const language = languageNow()
  const way = await onTheWay.begin({
    order: DAY,
    ask: true,
    minutes: Math.max(1, Math.round((Date.parse(stopAt) - Date.now()) / 60_000)),
    title: say('You are at work', language),
    text: say('The shop can see where you are during the working hours.', language),
    channel: say('Location at work', language)
  })
  useFollowStore.setState({ active: true, sharing: way.sharing })
  const after = await onTheWay.now()
  if (after.order === DAY) await onTheWay.takeKey({ order: DAY, key, url: `${API_URL}/location/by-key` })
  else if (!after.isAllowed) await apiFetch('/delivery/location/blocked', { method: 'POST', body: { reason: 'not_allowed' } })
}
