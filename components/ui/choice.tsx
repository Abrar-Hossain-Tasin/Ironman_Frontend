import { cn } from '@/lib/utils'

type ChoiceProps<T extends string> = {
  label: string
  options: [T, string][]
  /** One of them, or several. */
  chosen: T[]
  onChoose: (option: T) => void
}

/** Big buttons instead of a list that has to be opened. */
export function Choice<T extends string>({ label, options, chosen, onChoose }: ChoiceProps<T>) {
  return (
    <div role="group" aria-label={label}>
      <p className="font-semibold text-ironman-navy">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map(([option, name]) => (
          <button
            key={option}
            type="button"
            aria-pressed={chosen.includes(option)}
            onClick={() => onChoose(option)}
            className={cn('tap-target focus-ring rounded-lg border px-4 py-2 text-sm font-semibold', chosen.includes(option) ? 'border-ironman-navy bg-ironman-navy text-white' : 'border-ironman-navy-100 bg-white text-ironman-navy')}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}
