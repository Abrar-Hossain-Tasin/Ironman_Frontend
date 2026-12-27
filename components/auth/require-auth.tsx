'use client'

import { useEffect, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { PanelSkeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'
import { toast } from '@/lib/toast'
import { thisPage, withWish } from '@/lib/wanted-page'
import type { Right } from '@/types'

type RequireAuthProps = {
  /** Left out for pages of everybody who is signed in. */
  right?: Right
  children: ReactNode
}

export function RequireAuth({ right, children }: RequireAuthProps) {
  const router = useRouter()
  const pathname = usePathname()
  const accessToken = useAuthStore((state) => state.accessToken)
  const user = useAuthStore((state) => state.user)
  const hasHydrated = useAuthStore((state) => state.hasHydrated)
  const allowed = !right || Boolean(user?.rights?.includes(right))

  useEffect(() => {
    if (!hasHydrated) return
    if (!accessToken) {
      router.replace(withWish('/login', thisPage(pathname)))
      return
    }
    if (!allowed && user) {
      // Once, however often this runs until the other page is there
      toast.warning('This page does not belong to your work. Here is your first page.', { id: 'not-your-page' })
      router.replace(homeOf(user))
    }
  }, [accessToken, allowed, hasHydrated, pathname, router, user])

  // Until the sign-in is known, and for the moment on the way to another page
  if (!hasHydrated || !accessToken || !allowed) return <PanelSkeleton rows={3} />

  return <>{children}</>
}
