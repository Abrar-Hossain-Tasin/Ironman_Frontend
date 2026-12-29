'use client'

import { UpdateButton } from '@/components/app/update-notice'
import { appVersion, useAppUpdate } from '@/lib/app-update'
import { isApp } from '@/lib/phone'

/** Which version this phone has. The office asks for it on the phone, and after "Later" the update is found here. */
export function AppVersion() {
  const newest = useAppUpdate((state) => state.newest)
  if (!isApp) return null
  return (
    <section className="card flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6" aria-label="Version of the app">
      <div>
        <h2 className="heading">Version of the app</h2>
        <p>{newest ? `This phone has ${appVersion}. The new one is ${newest}.` : appVersion}</p>
      </div>
      {newest ? <UpdateButton /> : null}
    </section>
  )
}
