'use client'

import type { FormEvent, ReactNode } from 'react'
import { Modal } from '@/components/ui/modal'

// What they look like is in app/globals.css
export const inputStyle = 'field'
export const labelStyle = 'label'
export const mainButton = 'btn-main'
export const plainButton = 'btn-plain'
/** For the staff: big enough for wet or cold hands, and with an edge that is seen in the sun. */
export const bigMain = 'btn-main min-h-16 w-full rounded-[1.25rem] text-xl'
export const bigPlain = 'btn-plain min-h-16 w-full rounded-[1.25rem] border-soft-edge text-lg'

export function Field({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className={labelStyle}>{label}</span>
      {children}
    </label>
  )
}

type ReasonFieldProps = {
  value: string
  onChange: (reason: string) => void
  /** What people type most of the time, one tap is enough. */
  often?: string[]
  label?: string
}

export function ReasonField({ value, onChange, often = [], label = 'Reason (visible to the owner in the history)' }: ReasonFieldProps) {
  return (
    <div>
      <Field label={label}>
        <input className={inputStyle} value={value} onChange={(e) => onChange(e.target.value)} required />
      </Field>
      {often.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {often.map((text) => (
            <button key={text} type="button" onClick={() => onChange(text)} className="btn-plain px-4 font-normal">
              {text}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

type DialogProps = {
  title: string
  save: string
  /** For a box that asks whether something is cancelled: "Cancel" would be understood wrong there. */
  no?: string
  busy?: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
  children: ReactNode
}

/** A box above the page with a form in it. */
export function Dialog({ title, save, no = 'Cancel', busy = false, onSubmit, onClose, children }: DialogProps) {
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        {children}
        <div className="flex gap-3 pt-2 sm:justify-end">
          <button type="button" onClick={onClose} className={`${plainButton} flex-1 sm:flex-none`}>
            {no}
          </button>
          <button type="submit" disabled={busy} className={`${mainButton} flex-1 sm:flex-none`}>
            {save}
          </button>
        </div>
      </form>
    </Modal>
  )
}
