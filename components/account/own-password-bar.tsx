'use client'

import Link from 'next/link'
import { useAuthStore } from '@/lib/auth-store'

/** The office typed the first password, so somebody else knows it. Work goes on, but the line stays until it is changed. */
export function OwnPasswordBar() {
  const known = useAuthStore((state) => state.user?.passwordFromOffice)
  if (!known) return null
  return (
    <p className="note-warn mb-5 flex flex-wrap items-center justify-between gap-x-4 text-sm font-bold">
      <span>Your password was set by the office. Please choose one that only you know.</span>
      <Link href="/account#password" className="btn-text">
        Choose a password
      </Link>
    </p>
  )
}
