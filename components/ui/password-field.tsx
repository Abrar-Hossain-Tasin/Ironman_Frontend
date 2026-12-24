'use client'

import { useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'

type PasswordFieldProps = Omit<ComponentProps<'input'>, 'type'> & { label: string }

/** A password with a button that shows what was typed. */
export function PasswordField({ label, className, ...input }: PasswordFieldProps) {
  const [shown, setShown] = useState(false)
  return (
    <div className="relative">
      <label className="block">
        <span className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</span>
        <input {...input} type={shown ? 'text' : 'password'} className={cn(className, 'pr-12')} />
      </label>
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? 'Hide password' : 'Show password'}
        className="focus-ring absolute bottom-0 right-0 grid h-11 w-11 place-items-center rounded-lg text-gray-500 hover:text-ironman-navy"
      >
        {shown ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
      </button>
    </div>
  )
}
