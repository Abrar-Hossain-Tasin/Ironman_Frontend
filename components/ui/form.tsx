'use client'

import type { FormEvent, ReactNode } from 'react'
import { Modal } from '@/components/ui/modal'

export const inputStyle = 'tap-target mt-1 w-full rounded-lg border border-ironman-navy-100 bg-ironman-navy-50 px-3 py-2 focus-ring'
export const labelStyle = 'text-xs font-medium uppercase tracking-wide text-gray-500'
export const mainButton = 'tap-target focus-ring rounded-lg bg-ironman-red px-4 py-2 text-sm font-semibold text-white disabled:opacity-60'
export const plainButton =
  'tap-target focus-ring rounded-lg border border-ironman-navy-100 bg-white px-4 py-2 text-sm font-semibold text-ironman-navy disabled:opacity-60'

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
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

export function ReasonField({ value, onChange, often = [], label = 'Reason, the owner reads it in the history' }: ReasonFieldProps) {
  return (
    <div>
      <Field label={label}>
        <input className={inputStyle} value={value} onChange={(e) => onChange(e.target.value)} required />
      </Field>
      <div className="mt-2 flex flex-wrap gap-2">
        {often.map((text) => (
          <button
            key={text}
            type="button"
            onClick={() => onChange(text)}
            className="focus-ring rounded-full border border-ironman-navy-100 px-3 py-2 text-sm text-ironman-navy hover:bg-ironman-navy-50"
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

type DialogProps = {
  title: string
  save: string
  busy?: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
  children: ReactNode
}

/** A box above the page with a form in it. */
export function Dialog({ title, save, busy = false, onSubmit, onClose, children }: DialogProps) {
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-3">
        {children}
        <div className="flex items-center justify-end gap-2 border-t border-ironman-navy-100 pt-3">
          <button type="button" onClick={onClose} className={plainButton}>
            Cancel
          </button>
          <button type="submit" disabled={busy} className={mainButton}>
            {save}
          </button>
        </div>
      </form>
    </Modal>
  )
}
