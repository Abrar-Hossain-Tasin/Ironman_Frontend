'use client'

import { useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { inputStyle, labelStyle } from '@/components/ui/form'

type PasswordFieldProps = Omit<ComponentProps<'input'>, 'type' | 'className'> & { label: string }

/** A password with a button that shows what was typed. */
export function PasswordField({ label, ...input }: PasswordFieldProps) {
  const [shown, setShown] = useState(false)
  return (
    <div className="relative">
      <label className="block">
        <span className={labelStyle}>{label}</span>
        <input {...input} type={shown ? 'text' : 'password'} className={`${inputStyle} pr-14`} />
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
  )
}
