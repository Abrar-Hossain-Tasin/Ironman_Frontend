'use client'

import { useState, type FormEvent } from 'react'
import { dayText } from '@/lib/days'
import { isFull } from '@/lib/full'

type Typed = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

/** The bubble of the browser speaks the language of the browser and is gone after a moment. These words are ours. */
function inWords(field: Typed) {
  const { validity, type } = field
  const { min, max, minLength, title } = field as HTMLInputElement
  if (validity.customError) return field.validationMessage
  // A half typed date counts as empty in some browsers
  if (validity.valueMissing && !validity.badInput) return type === 'checkbox' ? 'Please tick this box.' : type.startsWith('select') || type.startsWith('date') ? 'Please choose one.' : 'Please fill in this field.'
  if (validity.typeMismatch && type === 'email') return 'Please enter a complete email address.'
  if (type.startsWith('date')) {
    if (validity.badInput) return type === 'date' ? 'Please fill in day, month and year.' : 'Please fill in the date and the time.'
    if (validity.rangeUnderflow) return `Please choose ${dayText(min.slice(0, 10), false)} or later.`
    if (validity.rangeOverflow) return `Please choose ${dayText(max.slice(0, 10), false)} or earlier.`
    return 'This date is not possible here.'
  }
  if (validity.rangeUnderflow) return `Please enter ${min} or more.`
  if (validity.rangeOverflow) return `Please enter ${max} or less.`
  if (validity.stepMismatch) return 'Please enter a whole number, without a comma or point.'
  if (validity.badInput) return 'Please enter a number.'
  if (validity.patternMismatch && title) return title
  if (validity.tooShort) return `Please enter at least ${minLength} characters.`
  return title || 'Please check this field.'
}

/** What is wrong with a field, right under it. The first one of a form gets the cursor. */
/** @param value of a field that a button can fill too. Then the complaint is over without a letter typed */
export function useProblem(value?: string) {
  const [problem, setProblem] = useState<string | null>(null)
  const [full, setFull] = useState<number | null>(null)
  const [before, setBefore] = useState(value)
  if (value !== before) {
    setBefore(value)
    setProblem(null)
  }
  return {
    problem: problem ?? (full ? `No more fits here: at most ${full} letters.` : null),
    watch: {
      onInvalidCapture(event: FormEvent<HTMLElement>) {
        const field = event.target as Typed
        event.preventDefault()
        field.setAttribute('aria-invalid', 'true')
        setProblem(inWords(field))
        if (field.form?.querySelector(':invalid:not(fieldset)') === field) field.focus()
      },
      onInput(event: FormEvent<HTMLElement>) {
        const field = event.target as HTMLInputElement
        field.removeAttribute('aria-invalid')
        setProblem(null)
        // The browser cuts the rest without a word
        setFull(field.maxLength > 0 && isFull(field.value, field.maxLength) ? field.maxLength : null)
      }
    }
  }
}
