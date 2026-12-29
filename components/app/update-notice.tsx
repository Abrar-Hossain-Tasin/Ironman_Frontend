'use client'

import { Download } from 'lucide-react'
import type { ReactNode } from 'react'
import { mainButton, plainButton } from '@/components/ui/form'
import { updateLater, updatePage, useAppUpdate } from '@/lib/app-update'
import { useAuthStore } from '@/lib/auth-store'
import { does } from '@/lib/menu'

/**
 * A new version is said above every page. If this one is too old, nothing else is shown. Only a delivery man keeps his pages:
 * the clothes and the money are already with him, and the backend still takes what he taps.
 */
export function UpdateNotice({ children }: { children: ReactNode }) {
  const { newest, isNeeded, isLater } = useAppUpdate()
  const user = useAuthStore((state) => state.user)
  const isOnTheRoad = Boolean(user && user.role !== 'owner' && does(user, 'DELIVER'))

  if (isNeeded && !isOnTheRoad) return <UpdateFirst />
  return (
    <>
      {isNeeded || (newest && !isLater) ? (
        <section aria-label="Update" className="border-b border-line bg-surface">
          <div role="status" className="container-page flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <p className="min-w-0 flex-1 basis-48 font-bold">{isNeeded ? 'This version of the app is too old. Please update it.' : 'A new version of the app is ready'}</p>
            <div className="flex flex-wrap gap-2">
              {isNeeded ? null : (
                <button type="button" onClick={updateLater} className={plainButton}>
                  Later
                </button>
              )}
              <UpdateButton />
            </div>
          </div>
        </section>
      ) : null}
      {children}
    </>
  )
}

export function UpdateButton({ className = '' }: { className?: string }) {
  return (
    <a href={updatePage} target="_blank" rel="noreferrer" className={`${mainButton} ${className}`}>
      <Download className="h-5 w-5" aria-hidden />
      Update
    </a>
  )
}

function UpdateFirst() {
  return (
    <main className="container-page grid min-h-[80dvh] content-center justify-items-center gap-4 py-10 text-center">
      <span className="tile">
        <Download className="h-6 w-6" aria-hidden />
      </span>
      <h1 className="text-2xl font-bold">Please update the app</h1>
      <p className="max-w-sm">This version is too old and does not work any more. Your account and your orders stay as they are.</p>
      <UpdateButton className="min-h-14 w-full max-w-sm text-base" />
    </main>
  )
}
