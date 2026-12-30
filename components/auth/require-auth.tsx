'use client'

import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useLocale } from 'next-intl'
import { usePathname, useRouter } from 'next/navigation'
import { LoadError } from '@/components/ui/load-error'
import { PanelSkeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'
import { toast } from '@/lib/toast'
import { thisPage, withWish } from '@/lib/wanted-page'
import { whenNamesChange } from '@/lib/words/names'
import { loadOfficeWords, officeWordsHere } from '@/lib/words/office'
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
  const words = useOfficeWords(Boolean(user && !user.rights?.includes('BOOK')))

  useEffect(() => {
    if (!hasHydrated) return
    if (!accessToken) {
      router.replace(withWish('/login', thisPage(pathname)))
      return
    }
    if (!allowed && user) {
      // Once, however often this runs until the other page is there. Below, because the title above says where he is now
      toast.warning('This page does not belong to your work. Here is your first page.', { id: 'not-your-page', position: 'bottom-center' })
      router.replace(homeOf(user))
    }
  }, [accessToken, allowed, hasHydrated, pathname, router, user])

  // Until the sign-in is known, and for the moment on the way to another page
  if (!hasHydrated || !accessToken || !allowed) return <PanelSkeleton rows={3} />
  if (words.failed) return <LoadError text="This page could not be loaded. Please check your internet connection." onRetry={words.load} />
  if (!words.ready) return <PanelSkeleton rows={3} />

  return <>{children}</>
}

/** A page of the shop or the office waits for its Bangla. */
function useOfficeWords(isStaff: boolean) {
  const needed = useLocale() === 'bn' && isStaff
  const here = useSyncExternalStore(whenNamesChange, officeWordsHere, () => false)
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => loadOfficeWords().then(() => setFailed(false), () => setFailed(true)), [])
  useEffect(() => {
    if (needed && !here) void load()
  }, [needed, here, load])
  return { ready: !needed || here, failed: failed && needed && !here, load }
}
