import { AmountInput } from '@/components/ui/amount-input'
import { Field, inputStyle } from '@/components/ui/form'

export type Worth = { price: string; years: string; months: string }

export const noWorth: Worth = { price: '', years: '', months: '' }

/** Null, if one of the two is empty. */
export function worthOf({ price, years, months }: Worth) {
  return price && (years || months) ? { customerPrice: Number(price), ageMonths: Number(years || 0) * 12 + Number(months || 0) } : null
}

/** What the customer paid for the piece once, and how old it is. */
export function WorthFields({ worth, onChange, required = false }: { worth: Worth; onChange: (worth: Worth) => void; required?: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
      <Field label="Purchase price, in taka">
        <AmountInput min={1} whole required={required} className={inputStyle} value={worth.price} onChange={(event) => onChange({ ...worth, price: event.target.value })} />
      </Field>
      <Field label="Age in years">
        <input type="number" inputMode="numeric" min={0} max={90} step={1} required={required} className={inputStyle} value={worth.years} onChange={(event) => onChange({ ...worth, years: event.target.value })} />
      </Field>
      <Field label="and months">
        <input type="number" inputMode="numeric" min={0} max={11} step={1} className={inputStyle} value={worth.months} onChange={(event) => onChange({ ...worth, months: event.target.value })} />
      </Field>
    </div>
  )
}
