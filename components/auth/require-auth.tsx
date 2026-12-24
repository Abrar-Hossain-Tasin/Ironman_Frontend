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

  if (!hasHydrated) {
    return <PanelSkeleton rows={3} />
  }

  if (!accessToken) {
    return <p className="rounded-lg bg-white p-5 text-sm font-semibold text-ironman-navy shadow-soft">Redirecting to login...</p>
  }

  if (!allowed) {
    return <p className="rounded-lg bg-white p-5 text-sm font-semibold text-ironman-navy shadow-soft">Redirecting...</p>
  }

  return <>{children}</>
}
