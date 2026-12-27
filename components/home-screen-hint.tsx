'use client'

import { useState, useSyncExternalStore } from 'react'
import Image from 'next/image'
import { ChevronRight, Ellipsis, Menu, Share, SquarePlus, type LucideIcon } from 'lucide-react'
import { CopyButton } from '@/components/ui/copy-button'
import { CloseButton, Modal } from '@/components/ui/modal'
import { fromHomeScreen, iphoneWindow } from '@/lib/home-screen'
import { recall, remember } from '@/lib/memory'
import { isApp } from '@/lib/phone'
import { useShopName } from '@/lib/shop'

const CLOSED = 'ironman-home-screen'
const never = () => () => {}

type HintProps = {
  /** With a button to close it. Closed once, it does not come back to such a place. */
  closes?: boolean
  className?: string
}

/** On an iPhone the website can stand among the apps and open like one. The line says so there, and shows how. */
export function HomeScreenHint({ closes = false, className }: HintProps) {
  const openIn = useSyncExternalStore(never, () => iphoneWindow(navigator.userAgent, fromHomeScreen()), () => null)
  const [isOpen, setIsOpen] = useState(false)
  const [isClosed, setIsClosed] = useState(false)
  const name = useShopName()

  if (isApp || !openIn || (closes && (isClosed || recall(CLOSED)))) return null

  function close() {
    remember(CLOSED, 'closed')
    setIsClosed(true)
  }

  return (
    <div className={className}>
      <div className="card flex items-center gap-2 p-2.5">
        <button type="button" onClick={() => setIsOpen(true)} aria-haspopup="dialog" className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left">
          <Image src="/icon-192.png" alt="" width={48} height={48} className="flex-none rounded-xl" />
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block font-bold">Use {name} like an app</span>
            <span className="mt-0.5 block text-sm text-muted">Add it to your Home Screen</span>
          </span>
          {closes ? null : <ChevronRight className="mr-2 h-5 w-5 flex-none" aria-hidden />}
        </button>
        {closes ? <CloseButton onClose={close} /> : null}
      </div>
      {isOpen ? (
        <Modal title={`Add ${name} to your Home Screen`} onClose={() => setIsOpen(false)}>
          {openIn === 'other-app' ? <SafariFirst /> : null}
          {/* The names of the buttons are the ones on the iPhone, so they stay English in the Bangla text too */}
          <ol className="space-y-4">
            <li className="flex items-center gap-3">
              <StepNumber>1</StepNumber>
              <p>
                Tap <Sign icon={Share} /> “Share”. If you do not see it, tap <Sign icon={Ellipsis} label="More" /> or <Sign icon={Menu} label="Page menu" /> first.
              </p>
            </li>
            <li className="flex items-center gap-3">
              <StepNumber>2</StepNumber>
              <p>
                Scroll down and tap <Sign icon={SquarePlus} /> “Add to Home Screen”.
              </p>
            </li>
            <li className="flex items-center gap-3">
              <StepNumber>3</StepNumber>
              <p>If “Open as Web App” is shown, keep it on. Then tap “Add”.</p>
            </li>
          </ol>
          <div className="mt-5 space-y-2 border-t border-line pt-4 text-sm text-muted">
            <p>“Add to Home Screen” is not in the list? Tap “Edit Actions” at the end of the list, or open the website in Safari.</p>
            <p>The first time you open it from your Home Screen, you may need to sign in again.</p>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}

/** The window of Facebook and the like has no "Add to Home Screen". */
function SafariFirst() {
  return (
    <div className="note-warn mb-5">
      <p>The website is open inside another app. Please open it in Safari first:</p>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <strong className="select-all break-all" translate="no">
          {window.location.host}
        </strong>
        <CopyButton text={window.location.origin} />
      </div>
    </div>
  )
}

function StepNumber({ children }: { children: string }) {
  return (
    <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-ironman-red font-bold text-white" aria-hidden>
      {children}
    </span>
  )
}

/** A button of the iPhone in the middle of a sentence. One without its name beside it needs a label. */
function Sign({ icon: Icon, label }: { icon: LucideIcon; label?: string }) {
  return (
    <span role={label ? 'img' : undefined} aria-label={label} className="mx-0.5 inline-grid h-7 w-7 place-items-center rounded-lg border border-edge align-middle">
      <Icon className="h-4 w-4" aria-hidden />
    </span>
  )
}
