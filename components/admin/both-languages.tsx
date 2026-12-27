'use client'

import { useRef } from 'react'
import { useLocale } from 'next-intl'
import { Field, Problem } from '@/components/ui/form'
import { brokenPlaces, missingPlaces, type Place } from '@/lib/places'
import { say } from '@/lib/words/words'

type OneLanguageProps = {
  label: string
  isBangla?: boolean
  value: string
  onChange: (text: string) => void
  /** What the page shows while the field is empty. */
  standard?: string
  rows?: number
  max?: number
  places?: Place[]
}

/** A field for a text with places in it. A tap on the name of a place writes it where the cursor is, so nobody types brackets. */
export function OneLanguage({ label, isBangla = false, value, onChange, standard, rows = 2, max = 600, places = [] }: OneLanguageProps) {
  const field = useRef<HTMLTextAreaElement>(null)
  const language = useLocale()

  function put(place: Place) {
    const { selectionStart: from, selectionEnd: until } = field.current ?? { selectionStart: value.length, selectionEnd: value.length }
    const words = `{${say(place.name, language)}}`
    onChange(value.slice(0, from) + words + value.slice(until))
    window.requestAnimationFrame(() => {
      field.current?.focus()
      field.current?.setSelectionRange(from + words.length, from + words.length)
    })
  }

  return (
    <div>
      <Field label={label}>
        <textarea ref={field} className="field" rows={rows} maxLength={max} lang={isBangla ? 'bn' : 'en'} placeholder={standard} translate="no" value={value} onChange={(event) => onChange(event.target.value)} />
      </Field>
      {places.length ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {places.map((place) => (
            <button key={place.kept} type="button" className="btn-plain min-h-9 px-3 text-xs font-normal" onClick={() => put(place)}>
              + {place.name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** @param kept the text as it goes to the backend. Empty: the standard text, which is always right */
export function placesProblem(kept: string, places: Place[], needsAll: boolean) {
  if (!kept.trim()) return null
  if (brokenPlaces(kept, places)) return 'Something in { } is changed. Please delete it and tap its name below the field again.'
  if (needsAll && missingPlaces(kept, places).length) return 'Something is missing that the system has to write in. Please tap its name below the field.'
  return null
}

export function PlacesProblem({ text }: { text: string | null }) {
  return <Problem text={text} />
}
