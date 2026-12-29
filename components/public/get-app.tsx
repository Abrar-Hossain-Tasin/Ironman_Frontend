'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import { Download } from 'lucide-react'
import { HomeScreenHint } from '@/components/home-screen-hint'
import { OwnText, useIsShown } from '@/components/own-text'
import { CopyButton } from '@/components/ui/copy-button'
import { mainButton, plainButton } from '@/components/ui/form'
import { appFile, isInsideAnotherApp } from '@/lib/app-file'

const never = () => () => {}
type Device = 'android' | 'inside-another-app' | 'iphone' | 'other'

function deviceNow(): Device {
  const agent = navigator.userAgent
  if (/iPhone|iPad/.test(agent)) return 'iphone'
  if (!agent.includes('Android')) return 'other'
  return isInsideAnotherApp(agent) ? 'inside-another-app' : 'android'
}

/** The server does not know the device, so it says what is right for an Android phone. */
const useDevice = () => useSyncExternalStore<Device>(never, deviceNow, () => 'android')

const steps = [
  'Tap “Download”. If the browser asks whether you want to keep the file, say yes.',
  'Open the file when it is there. You find it in the list of downloads too.',
  'If the phone does not allow it yet, tap “Settings” and switch on “Allow from this source”. Then go back.',
  'Tap “Install”, or “Update” if you have the app already.'
]

/** Loading the app file, for the first time or because there is a new version. */
export function GetApp({ file }: { file: NonNullable<typeof appFile> }) {
  const device = useDevice()
  if (device === 'iphone')
    return (
      <div className="max-w-xl space-y-4">
        <p className="text-lg">This app is only for Android phones. On an iPhone the website itself works like an app.</p>
        <HomeScreenHint />
        <Link href="/" className={plainButton}>
          Home page
        </Link>
      </div>
    )
  return (
    <div className="max-w-xl space-y-6">
      {device === 'android' ? null : <OpenOnPhone isInside={device === 'inside-another-app'} />}
      <div className="card p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <Image src="/icon-192.png" alt="" width={64} height={64} className="flex-none rounded-xl" />
          <div>
            <h2 className="heading">Android app</h2>
            <p className="text-muted">
              Version {file.version}, {file.size} MB
            </p>
          </div>
        </div>
        <a href={file.address} download className={`${device === 'android' ? mainButton : plainButton} mt-5 min-h-14 w-full text-base`}>
          <Download className="h-5 w-5" aria-hidden />
          Download
        </a>
      </div>
      <section aria-labelledby="how">
        <h2 id="how" className="heading">
          How to install it
        </h2>
        <ol className="mt-3 space-y-3">
          {steps.map((step, index) => (
            <li key={step} className="flex items-start gap-3">
              <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-ironman-red font-bold text-white" aria-hidden>
                {index + 1}
              </span>
              <p className="pt-1.5">{step}</p>
            </li>
          ))}
        </ol>
      </section>
      <p className="well p-4">You have the app already? Do not delete it first. The new version takes its place, and you stay signed in.</p>
    </div>
  )
}

function OpenOnPhone({ isInside }: { isInside: boolean }) {
  return (
    <div className="note-warn">
      <p>{isInside ? 'The website is open inside another app, and the download may not work here. Please open this address in Chrome:' : 'The app is for Android phones. Please open this address on the phone:'}</p>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <strong className="select-all break-all" translate="no">
          {window.location.host}/app
        </strong>
        <CopyButton text={`${window.location.origin}/app`} />
      </div>
    </div>
  )
}

/** On the landing page. An iPhone sees the line about its Home Screen there instead. */
export function AppCard({ className }: { className?: string }) {
  const device = useDevice()
  const isShown = useIsShown()
  if (!appFile || device === 'iphone' || !isShown('app')) return null
  return (
    <section className={className} aria-labelledby="app">
      <div className="card flex flex-wrap items-center gap-x-6 gap-y-4 p-5 sm:p-7">
        <Image src="/icon-192.png" alt="" width={64} height={64} className="flex-none rounded-xl" />
        <div className="min-w-0 flex-1 basis-48">
          <h2 id="app" className="heading">
            <OwnText of="app.title" />
          </h2>
          <p className="text-muted">
            <OwnText of="app.text" />
          </p>
        </div>
        <Link href="/app" className={`${mainButton} min-h-14 w-full px-8 text-base sm:w-auto`}>
          <Download className="h-5 w-5" aria-hidden />
          Get the app
        </Link>
      </div>
    </section>
  )
}
