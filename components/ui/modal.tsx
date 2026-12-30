'use client'

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { clearError } from '@/lib/toast'
import { useBackCloses } from '@/lib/use-back-closes'
import { useBoxError } from '@/lib/use-box-error'
import { useTypedHere } from '@/lib/use-typed-here'
import { cn } from '@/lib/utils'

const reachable = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]'

/** What lies over the page behind a box, and the box itself. The preview of the office draws them too. */
// Without a margin, also where it stands in a list of boxes with space between them
export const overlayBack =
  'fixed inset-0 z-50 !m-0 flex items-end justify-center bg-ironman-navy-dark/50 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-[calc(0.75rem+env(safe-area-inset-top))] sm:items-center sm:px-6'
export const overlayBox = 'flex max-h-full w-full min-w-0 max-w-md animate-pop flex-col overflow-hidden rounded-xl bg-surface shadow-over outline-none'

type OverlayProps = {
  label: string
  onClose: () => void
  /** A tap beside the box closes it too. Not for forms, there it would throw away what was typed. */
  closeOutside?: boolean
  /** The form keeps what was typed for the next time, so "Back" does not ask. */
  keepsTyped?: boolean
  className?: string
  children: ReactNode
}

/** Something that has to be closed before the page goes on. The keyboard stays inside. Escape and "Back" close it, but not what is typed without a question. */
export function Overlay({ label, onClose, closeOutside = false, keepsTyped = false, className, children }: OverlayProps) {
  const box = useRef<HTMLDivElement>(null)
  const [before] = useState(() => (typeof document === 'undefined' ? null : document.activeElement))
  const { watch, isTyped } = useTypedHere()
  const [isAsking, setAsking] = useState(false)
  /** By a key that is easily touched by mistake. A second time means: no, stay. */
  const leave = () => (isAsking ? setAsking(false) : !keepsTyped && isTyped() ? setAsking(true) : onClose())
  useBackCloses(leave)

  useEffect(() => {
    if (!box.current?.contains(document.activeElement)) box.current?.focus()
    return () => {
      if (before instanceof HTMLElement) before.focus()
      // The button that opened the box is often gone after the work is done. Then the title of the page is next, not the very beginning
      setTimeout(() => {
        if (document.activeElement === document.body) document.querySelector<HTMLElement>('h1[tabindex]')?.focus({ preventScroll: true })
      }, 700)
    }
  }, [before])

  // The button that was pressed can be gone, for example after "Next". Without this Escape would reach nobody
  useEffect(() => {
    if (document.activeElement === document.body) box.current?.focus()
  })

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.stopPropagation()
      leave()
    }
    if (event.key !== 'Tab' || !box.current) return
    const all = box.current.querySelectorAll<HTMLElement>(reachable)
    const [first, last] = [all[0], all[all.length - 1]]
    const now = document.activeElement
    if (event.shiftKey ? now === first || now === box.current : now === last) {
      event.preventDefault()
      const next = event.shiftKey ? last : first
      next?.focus()
    }
  }

  return (
    <div
      className={overlayBack}
      onMouseDown={(event) => closeOutside && event.target === event.currentTarget && onClose()}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        {...watch}
        className={cn(overlayBox, className)}
      >
        {children}
        {isAsking ? (
          <div role="alert" className="flex-none space-y-3 border-t border-line bg-warn-soft px-5 py-4">
            <p className="font-bold">This is not saved yet. Throw away what you have typed?</p>
            <div className="flex flex-wrap gap-3">
              <button type="button" autoFocus onClick={() => setAsking(false)} className="btn-main flex-1">
                Go on typing
              </button>
              <button type="button" onClick={onClose} className="btn-plain flex-1">
                Throw it away
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

type ModalProps = {
  title: string
  /** For a form with a lot in it. "screen": as wide as a computer allows. */
  wide?: boolean | 'screen'
  keepsTyped?: boolean
  onClose: () => void
  children: ReactNode
}

/** A box above the page. At the bottom of a phone, in the middle of a big screen. */
export function Modal({ title, wide = false, keepsTyped, onClose, children }: ModalProps) {
  const wrong = useBoxError()
  // A new box begins without the message of the last one
  useEffect(() => clearError, [])
  return (
    <Overlay label={title} onClose={onClose} keepsTyped={keepsTyped} className={wide === 'screen' ? 'max-w-5xl' : wide ? 'max-w-2xl' : undefined}>
      <div className="flex items-center justify-between gap-3 py-3 pl-5 pr-3">
        <h2 className="text-xl font-bold">{title}</h2>
        <CloseButton onClose={onClose} />
      </div>
      <div className="overflow-y-auto overscroll-contain px-5 pb-5 pt-1">{children}</div>
      {/* Below everything that scrolls, so it is seen wherever somebody is in a long form */}
      {wrong ? (
        <p role="alert" className="flex-none border-t border-bad/25 bg-bad-soft px-5 py-3 font-bold text-bad">
          {wrong}
        </p>
      ) : null}
    </Overlay>
  )
}

export function CloseButton({ onClose, className }: { onClose: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClose} aria-label="Close" className={cn('btn-round', className)}>
      <X className="h-5 w-5" aria-hidden />
    </button>
  )
}
