'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useSyncExternalStore } from 'react'
import { Welcome } from '@/components/app/welcome'
import { PanelSkeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'

const { onFinishHydration, hasHydrated: hasReadPhone } = useAuthStore.persist

/** The app always starts here. Who is signed in goes on to the own first page, and does not see the welcome. */
export default function AppStartPage() {
  const router = useRouter()
  const { user, accessToken, hasHydrated } = useAuthStore()
  // The phone knows whether somebody is signed in. On slow internet the welcome does not wait for the server
  const isRead = useSyncExternalStore(onFinishHydration, hasReadPhone, () => false)
  const home = user && accessToken ? homeOf(user) : null

  useEffect(() => {
    if (hasHydrated && home) router.replace(home)
  }, [hasHydrated, home, router])

  if (isRead && !user) return <Welcome />
  return (
    <main className="container-page py-10">
      <PanelSkeleton rows={3} />
    </main>
  )
}
