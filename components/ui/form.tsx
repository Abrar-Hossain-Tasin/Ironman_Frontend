'use client'

import { useEffect, useRef, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { useLocale } from 'next-intl'
import { Modal } from '@/components/ui/modal'
import { cn } from '@/lib/utils'
import { useProblem } from '@/components/ui/problem'
import { say } from '@/lib/words/words'

// What they look like is in app/globals.css
export const inputStyle = 'field'
export const labelStyle = 'label'
export const mainButton = 'btn-main'
export const plainButton = 'btn-plain'
/** For the staff: big enough for wet or cold hands, and with an edge that is seen in the sun. */
export const bigMain = 'btn-main min-h-16 w-full rounded-xl text-xl'
export const bigPlain = 'btn-plain min-h-16 w-full rounded-xl border-edge text-lg'

type FieldProps = {
  label: string
  className?: string
  /** A mistake that only the page can know. */
  wrong?: string
  /** What stands in the field, if a button beside it can fill it too. */
  value?: string
  children: ReactNode
}

export function Field({ label, className = '', wrong, value, children }: FieldProps) {
  const { problem, watch } = useProblem(value)
  return (
    <label className={`block ${className}`} {...watch}>
      <span className={labelStyle}>{label}</span>
      {children}
      <Problem text={problem ?? wrong} />
    </label>
  )
}

export function Problem({ text }: { text?: string | null }) {
  return text ? (
    <span role="alert" className="mt-1.5 block text-sm font-bold text-bad">
      {text}
    </span>
  ) : null
}

/** A dot or a single letter explains nothing. The backend counts the letters the same way, with the signs over and under the Bangla ones: SaysWhy. */
const saysWhy = (text: string) => (text.match(/[\p{L}\p{Mn}\p{Mc}]/gu)?.length ?? 0) >= 3

/** Words that somebody can understand later. */
export function WordsInput({ value, ...input }: Omit<ComponentProps<'input'>, 'value'> & { value: string }) {
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => box.current?.setCustomValidity(value.trim() && !saysWhy(value) ? 'Please write in a few words why.' : ''), [value])
  return <input ref={box} className={inputStyle} required value={value} {...input} />
}

/** The same with room for a whole question. */
function WordsArea({ value, ...input }: Omit<ComponentProps<'textarea'>, 'value'> & { value: string }) {
  const box = useRef<HTMLTextAreaElement>(null)
  useEffect(() => box.current?.setCustomValidity(value.trim() && !saysWhy(value) ? 'Please write in a few words why.' : ''), [value])
  return <textarea ref={box} rows={3} maxLength={300} className={inputStyle} required value={value} {...input} />
}

type ReasonFieldProps = {
  value: string
  onChange: (reason: string) => void
  /** What people type most of the time, one tap is enough. */
  often?: string[]
  label?: string
  /** Several lines, for something that a customer reads. */
  long?: boolean
}

export function ReasonField({ value, onChange, often = [], long = false, label = 'Reason (visible to the owner in the history)' }: ReasonFieldProps) {
  const language = useLocale()
  // A ready-made reason is kept in English, so everybody reads it in their own language. The box shows it like its button
  const shown = often.includes(value) ? say(value, language) : value
  const keep = (typed: string) => onChange(often.find((text) => say(text, language) === typed) ?? typed)
  return (
    <div>
      <Field label={label} value={value}>
        {long ? <WordsArea value={shown} onChange={(e) => keep(e.target.value)} /> : <WordsInput value={shown} onChange={(e) => keep(e.target.value)} />}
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
  /** Why the button cannot be pressed yet. */
  whyNot?: string
  /** The buttons stay in sight while a long form scrolls behind them. */
  long?: boolean
  wide?: boolean
  /** "Back" does not ask, because the form keeps what was typed for the next time. */
  keepsTyped?: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
  children: ReactNode
}

/** A box above the page with a form in it. */
export function Dialog({ title, save, no = 'Cancel', busy = false, whyNot, long = false, wide = false, keepsTyped, onSubmit, onClose, children }: DialogProps) {
  return (
    <Modal title={title} wide={wide} keepsTyped={keepsTyped} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        {children}
        {whyNot ? <p className="text-sm font-bold text-warn">{whyNot}</p> : null}
        <div className={cn('flex gap-3 pt-2 sm:justify-end', long && 'sticky -bottom-5 z-10 -mx-5 -mb-5 border-t border-line bg-surface px-5 pb-5 pt-3')}>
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
