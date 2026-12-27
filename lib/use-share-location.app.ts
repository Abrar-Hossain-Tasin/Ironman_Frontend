'use client'

import { App } from '@capacitor/app'
import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { API_URL, hadNoAnswer } from '@/lib/api-base'
import { languageNow } from '@/lib/language'
import { onTheWay } from '@/lib/on-the-way'
import { say } from '@/lib/words/words'
import type { Sharing } from './use-share-location'

export type { Sharing }

export const sharingText = {
  on: 'The customer can see your location on the map, also when your screen is off. It ends when you tap “I am here”.',
  blocked: 'The customer cannot see you on the map. Switch on the location of this phone, and allow this app to use the exact location.'
}

export const openLocationSettings: (() => void) | null = () => void onTheWay.openSettings()

const AGAIN_AFTER_SECONDS = 5

/**
 * The same as in the browser, but Android goes on by itself: with the screen off, in Google Maps, and when this page is
 * closed. So nothing ends here when somebody looks at another page.
 */
export function useShareLocation(orderId: string | null | undefined, isKnown: boolean): Sharing {
  const [state, setState] = useState<Sharing>('off')
  /** The order for which Android has begun. */
  const [begun, setBegun] = useState<string | null>(null)

  useEffect(() => {
    if (orderId === undefined) return
    setState('off')
    setBegun(null)
    if (orderId === null) {
      void onTheWay.end()
      return
    }
    let isOver = false
    let sharing: Sharing = 'off'

    function show(next: Sharing) {
      if (isOver) return
      sharing = next
      setState(next)
    }
    async function begin(ask: boolean) {
      const now = await onTheWay.now()
      // At the tap already, and not only when the shop knows it: a moment later he may look at a map, and from there Android lets nobody begin
      const way = now.order === orderId ? now : await onTheWay.begin({ order: orderId!, ask, ...words() })
      show(way.sharing)
      if (!isOver) setBegun((await onTheWay.now()).order === orderId ? orderId! : null)
    }

    const changes = onTheWay.addListener('changed', (way) => {
      if (way.order === orderId || !way.order) show(way.sharing)
    })
    // He comes back from the settings, where he has allowed it
    const back = App.addListener('resume', () => {
      if (sharing === 'blocked') void begin(false)
    })
    void begin(true)
    return () => {
      isOver = true
      void changes.then((listener) => listener.remove())
      void back.then((listener) => listener.remove())
    }
  }, [orderId])

  useEffect(() => {
    if (!begun || !isKnown) return
    let timer = 0
    let isOver = false

    async function bringKey(order: string) {
      try {
        if ((await onTheWay.now()).hasKey) return
        const { key } = await apiFetch<{ key: string }>('/delivery/location/key', { method: 'POST', body: { orderId: order } })
        if (!isOver) await onTheWay.takeKey({ order, key, url: `${API_URL}/location/by-key` })
      } catch (err) {
        // A no of the shop stays a no: the visit is over or with somebody else, and his list is about to say so
        if (!isOver && hadNoAnswer(err)) timer = window.setTimeout(() => void bringKey(order), AGAIN_AFTER_SECONDS * 1000)
      }
    }

    void bringKey(begun)
    return () => {
      isOver = true
      window.clearTimeout(timer)
    }
  }, [begun, isKnown])

  return state
}

/** For the notification of Android, which stands outside of our pages. */
function words() {
  const language = languageNow()
  return {
    title: say('You are on the way to a customer', language),
    text: say('The customer can see where you are until you arrive.', language),
    channel: say('Location on the way', language)
  }
}
