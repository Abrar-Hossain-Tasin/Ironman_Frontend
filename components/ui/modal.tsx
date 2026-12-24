import type { ReactNode } from 'react'
import { X } from 'lucide-react'

type ModalProps = {
  title: string
  onClose: () => void
  children: ReactNode
}

/** A box above the page. At the bottom of a phone, in the middle of a big screen. */
export function Modal({ title, onClose, children }: ModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-lg bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-ironman-navy-100 px-5 py-3">
          <h3 className="text-lg font-bold text-ironman-navy">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="focus-ring rounded-full p-1 text-ironman-navy">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  )
}
