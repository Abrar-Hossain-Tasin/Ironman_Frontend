'use client'

import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { toast } from '@/lib/toast'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { sendWaiting, useTapList, waitingOf } from '@/lib/tap-list'
import { cn } from '@/lib/utils'

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const clearAuth = useAuthStore((state) => state.clearAuth)

  return (
    <button
      type="button"
      className={cn('btn-plain px-4', className)}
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
      <LogOut className="h-4 w-4" aria-hidden />
      Sign out
    </button>
  )
}
