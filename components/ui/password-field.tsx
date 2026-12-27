'use client'

import { useId, useState, type ChangeEvent, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { inputStyle, labelStyle, Problem } from '@/components/ui/form'
import { useProblem } from '@/components/ui/problem'
import { passwordRule } from '@/lib/password'
import { latinDigits } from '@/lib/utils'

type PasswordFieldProps = Omit<ComponentProps<'input'>, 'type' | 'className'> & { label: string; wrong?: string }

/** A password with a button that shows what was typed. */
export function PasswordField({ label, wrong, onChange, ...input }: PasswordFieldProps) {
  const [shown, setShown] = useState(false)
  const { problem, watch } = useProblem()
  const rule = useId()
  const isNew = input.autoComplete === 'new-password'
  const mistake = problem ?? wrong

  /** A Bangla keyboard writes ১২৩, an English one 123. For the person it is the same password. */
  function change(event: ChangeEvent<HTMLInputElement>) {
    const typed = latinDigits(event.target.value)
    if (typed !== event.target.value) event.target.value = typed
    onChange?.(event)
  }

  return (
    <div {...watch}>
      <div className="relative">
        <label className="block">
          <span className={labelStyle}>{label}</span>
          <input {...(isNew ? { pattern: passwordRule.pattern, title: passwordRule.mistake, maxLength: 72, 'aria-describedby': rule } : {})} {...input} type={shown ? 'text' : 'password'} className={`${inputStyle} pr-14`} onChange={change} />
        </label>
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          className="absolute bottom-0.5 right-1 grid h-11 w-11 place-items-center rounded-xl text-muted hover:text-ironman-navy"
        >
          {shown ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
        </button>
      </div>
      {isNew && !mistake ? (
        <p id={rule} className="mt-1 text-sm text-muted">
          {passwordRule.hint}
        </p>
      ) : null}
      <Problem text={mistake} />
    </div>
  )
}
