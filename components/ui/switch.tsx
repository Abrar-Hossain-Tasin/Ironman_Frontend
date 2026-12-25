import { cn } from '@/lib/utils'

type SwitchProps = { label: string; /** For somebody who only hears the page, where the label alone does not say what is switched. */ name?: string; on: boolean; disabled?: boolean; onChange: (on: boolean) => void; children?: React.ReactNode }

/** On or off, and it counts at once. */
export function Switch({ label, name = label, on, disabled = false, onChange, children }: SwitchProps) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={name} disabled={disabled} onClick={() => onChange(!on)} className="flex min-h-11 w-full items-center gap-4 rounded-2xl text-left disabled:opacity-60">
      <span className={cn('relative h-8 w-14 flex-none rounded-full border transition-colors', on ? 'border-good bg-good' : 'border-soft-edge bg-soft shadow-in-sm')} aria-hidden>
        <span className={cn('absolute left-[3px] top-[3px] h-6 w-6 rounded-full transition-transform', on ? 'translate-x-6 bg-white' : 'bg-soft-edge')} />
      </span>
      <span>
        <span className="block font-bold">{label}</span>
        {children ? <span className="block text-sm text-muted">{children}</span> : null}
      </span>
    </button>
  )
}
