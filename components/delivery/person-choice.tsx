'use client'

import { useState } from 'react'
import { Field, inputStyle, plainButton } from '@/components/ui/form'
import type { StopResponse } from '@/types'

/** The names that the customer wrote down for this address. */
export function peopleAt({ place }: StopResponse) {
  return [place?.contactName ?? '', ...(place?.people ?? [])].filter(Boolean)
}

type PersonChoiceProps = {
  question: string
  people: string[]
  name: string
  onName: (name: string) => void
}

/** Who stands at the door. One tap for the people of the address, everybody else is typed. */
export function PersonChoice({ question, people, name, onName }: PersonChoiceProps) {
  const [isOther, setOther] = useState(name !== '' && !people.includes(name))
  return (
    <fieldset className="min-w-0">
      <legend className="font-bold">{question}</legend>
      <div className="mt-2 flex flex-wrap gap-3">
        {people.map((one) => (
          <BigChoice key={one} label={one} active={!isOther && one === name} onClick={() => (onName(one), setOther(false))} />
        ))}
        <BigChoice label="Somebody else" active={isOther} onClick={() => (onName(''), setOther(true))} />
      </div>
      {isOther ? (
        <div className="mt-3">
          <Field label="Name">
            <input className={inputStyle} value={name} maxLength={120} onChange={(event) => onName(event.target.value)} />
          </Field>
        </div>
      ) : null}
    </fieldset>
  )
}

export function BigChoice({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={`${plainButton} min-h-12 border-edge text-lg`}>
      {label}
    </button>
  )
}
