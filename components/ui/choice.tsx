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
      <p className="font-bold">{label}</p>
      <div className="mt-2 flex flex-wrap gap-3">
        {options.map(([option, name]) => (
          <button key={option} type="button" aria-pressed={chosen.includes(option)} onClick={() => onChoose(option)} className="btn-plain">
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}
