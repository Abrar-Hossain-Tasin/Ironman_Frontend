import { AmountInput } from '@/components/ui/amount-input'
import { Field, inputStyle } from '@/components/ui/form'

export type Worth = { price: string; years: string; months: string }

export const noWorth: Worth = { price: '', years: '', months: '' }

/** What the customer has typed of it. One of the two alone counts too, and the other one can follow. */
export function worthOf({ price, years, months }: Worth) {
  return { customerPrice: price ? Number(price) : null, ageMonths: years || months ? Number(years || 0) * 12 + Number(months || 0) : null }
}

export function isWhole(worth: Worth) {
  const { customerPrice, ageMonths } = worthOf(worth)
  return customerPrice !== null && ageMonths !== null
}

/** What the customer paid for the piece once, and how old it is. */
export function WorthFields({ worth, onChange, required = false }: { worth: Worth; onChange: (worth: Worth) => void; required?: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
      <Field label="Purchase price, in taka">
        <AmountInput min={1} whole required={required} className={inputStyle} value={worth.price} onChange={(event) => onChange({ ...worth, price: event.target.value })} />
      </Field>
      <Field label="Age in years">
        <AmountInput min={0} max={90} whole pieces required={required && !worth.months} className={inputStyle} value={worth.years} onChange={(event) => onChange({ ...worth, years: event.target.value })} />
      </Field>
      <Field label="and months">
        <AmountInput min={0} max={11} whole pieces required={false} className={inputStyle} value={worth.months} onChange={(event) => onChange({ ...worth, months: event.target.value })} />
      </Field>
    </div>
  )
}
