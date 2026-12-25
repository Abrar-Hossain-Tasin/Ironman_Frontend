'use client'

import { useRouter } from 'next/navigation'
import { toast } from '@/lib/toast'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { sendWaiting, useTapList, waitingOf } from '@/lib/tap-list'

export function LogoutButton() {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const clearAuth = useAuthStore((state) => state.clearAuth)

  return (
    <button
      type="button"
      className="tap-target rounded-lg border border-ironman-navy px-3 py-2 text-sm font-semibold text-ironman-navy"
      onClick={() => {
        void (async () => {
          if (user) {
            await sendWaiting(user.id)
            const waiting = waitingOf(useTapList.getState().taps, user.id).length
            if (waiting) {
              toast.error(`Please stay signed in: ${waiting} ${waiting === 1 ? 'step waits' : 'steps wait'} on this phone and must be sent first.`)
              return
            }
          }
          try {
            await apiFetch('/auth/logout', { method: 'POST', skipRefresh: true })
          } finally {
            clearAuth()
            router.push('/login')
          }
        })()
      }}
    >
      Logout
    </button>
  )
}
