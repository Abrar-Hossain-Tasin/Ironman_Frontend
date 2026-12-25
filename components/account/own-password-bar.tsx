'use client'

import Link from 'next/link'
import { useAuthStore } from '@/lib/auth-store'

/** The office typed the first password, so somebody else knows it. Work goes on, but the line stays until it is changed. */
export function OwnPasswordBar() {
  const known = useAuthStore((state) => state.user?.passwordFromOffice)
  if (!known) return null
  return (
    <div className="bg-amber-50">
      <p className="container-page flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 text-sm font-semibold text-ironman-navy">
        <span>The office knows your password. Please choose one that only you know.</span>
        <Link href="/account#password" className="tap-target inline-flex items-center text-ironman-red underline">
          Choose a password
        </Link>
      </p>
    </div>
  )
}
