'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { readTaps, sendWaiting, useTapList, waitingOf } from '@/lib/tap-list'

const HERE = '/delivery/waiting'

/** Sends what waits on this phone, on every page, and says so as long as something waits. */
export function WaitingBar({ userId }: { userId: string }) {
  const taps = useTapList((state) => state.taps)
  const pathname = usePathname()
  const waiting = waitingOf(taps, userId).length
  const refused = taps.filter((tap) => tap.userId === userId && tap.state === 'refused').length

  useEffect(() => {
    void readTaps().then(() => sendWaiting(userId))
    const send = () => {
      if (document.visibilityState === 'visible' && waitingOf(useTapList.getState().taps, userId).length) void sendWaiting(userId)
    }
    const timer = window.setInterval(send, 20000)
    window.addEventListener('online', send)
    document.addEventListener('visibilitychange', send)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('online', send)
      document.removeEventListener('visibilitychange', send)
    }
  }, [userId])

  if (pathname === HERE || waiting + refused === 0) return null
  return (
    <Link href={HERE} className={`focus-ring block px-4 py-3 text-center font-semibold ${refused ? 'bg-ironman-red text-white' : 'bg-yellow-100 text-ironman-navy'}`}>
      {refused ? `${refused} ${refused === 1 ? 'step' : 'steps'} did not fit. Please look here.` : `No internet: ${waiting} ${waiting === 1 ? 'step waits' : 'steps wait'} on this phone.`}
    </Link>
  )
}
