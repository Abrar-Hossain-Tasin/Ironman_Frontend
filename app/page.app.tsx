'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { PanelSkeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'

/** The app always starts here and goes on to the first page of the person. */
export default function AppStartPage() {
  const router = useRouter()
  const { user, accessToken, hasHydrated } = useAuthStore()

  useEffect(() => {
    if (hasHydrated) router.replace(user && accessToken ? homeOf(user) : '/login')
  }, [accessToken, hasHydrated, router, user])

  return (
    <main className="container-page py-10">
      <PanelSkeleton rows={3} />
    </main>
  )
}
