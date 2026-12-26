import { Minus, Plus } from 'lucide-react'
import { plainButton } from '@/components/ui/form'

export function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <div className="flex flex-none items-center gap-2">
      <button type="button" className={`${plainButton} px-0`} aria-label={`Remove one: ${label}`} onClick={() => onChange(Math.max(0, value - 1))}>
        <Minus className="h-5 w-5" aria-hidden />
      </button>
      <span className="w-8 text-center text-xl font-bold">{value}</span>
      <button type="button" className={`${plainButton} px-0`} aria-label={`Add one: ${label}`} onClick={() => onChange(value + 1)}>
        <Plus className="h-5 w-5" aria-hidden />
      </button>
    </div>
  )
}
