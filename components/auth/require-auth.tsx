'use client'

import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { PanelSkeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'
import type { Right } from '@/types'

type RequireAuthProps = {
  /** Left out for pages of everybody who is signed in. */
  right?: Right
  children: ReactNode
}

export function RequireAuth({ right, children }: RequireAuthProps) {
  const router = useRouter()
  const accessToken = useAuthStore((state) => state.accessToken)
  const user = useAuthStore((state) => state.user)
  const hasHydrated = useAuthStore((state) => state.hasHydrated)
  const allowed = !right || Boolean(user?.rights?.includes(right))

  useEffect(() => {
    if (!hasHydrated) return
    if (!accessToken) {
      router.replace('/login')
      return
    }
    if (!allowed && user) {
      router.replace(homeOf(user))
    }
  }, [accessToken, allowed, hasHydrated, router, user])

  // Until the sign-in is known, and for the moment on the way to another page
  if (!hasHydrated || !accessToken || !allowed) return <PanelSkeleton rows={3} />

  return <>{children}</>
}
