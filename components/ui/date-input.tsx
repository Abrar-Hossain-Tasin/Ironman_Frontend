'use client'

import type { ComponentProps } from 'react'
import { inputStyle } from '@/components/ui/form'
import { dayText, hourText } from '@/lib/days'
import { cn } from '@/lib/utils'

/**
 * A day. The browser writes it as its own language wants it, for example "12/27/2026" on a Bangla page. So the day stands over it
 * as everywhere else, until somebody goes into the field to type. With withTime the value is "2026-12-27T20:07".
 */
export function DateInput({ className, value, withTime, ...input }: Omit<ComponentProps<'input'>, 'type' | 'value'> & { value: string; withTime?: boolean }) {
  const [day, time] = value.split('T')
  const text = value && `${dayText(day, false).replace(/^\w+ /, '')} ${day.slice(0, 4)}`
  return (
    <span className={cn('relative block', className)}>
      <input type={withTime ? 'datetime-local' : 'date'} value={value} {...input} className={cn(inputStyle, 'peer mt-0 [&:not(:focus)::-webkit-datetime-edit]:opacity-0')} />
      {/* In a narrow field the letters get smaller, so that the year is never cut off */}
      <span className="pointer-events-none absolute inset-y-0 left-4 right-10 flex items-center overflow-hidden whitespace-nowrap [container-type:inline-size] peer-focus:hidden" aria-hidden>
        {value ? <span className={time ? 'text-[clamp(0.7rem,7.5cqw,1rem)]' : 'text-[clamp(0.7rem,12.5cqw,1rem)]'}>{time ? `${text}, ${hourText(time)}` : text}</span> : <span className="text-muted">Choose</span>}
      </span>
    </span>
  )
}
