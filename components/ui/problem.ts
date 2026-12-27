'use client'

import { useState, type FormEvent } from 'react'

type Typed = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

/** The bubble of the browser speaks the language of the browser and is gone after a moment. These words are ours. */
function inWords(field: Typed) {
  const { validity, type } = field
  const { min, max, minLength, title } = field as HTMLInputElement
  if (validity.customError) return field.validationMessage
  if (validity.valueMissing) return type === 'checkbox' ? 'Please tick this box.' : type.startsWith('select') || type.startsWith('date') ? 'Please choose one.' : 'Please fill in this field.'
  if (validity.typeMismatch && type === 'email') return 'Please enter a complete email address.'
  if (type.startsWith('date')) return 'This date is not possible here.'
  if (validity.rangeUnderflow) return `Please enter ${min} or more.`
  if (validity.rangeOverflow) return `Please enter ${max} or less.`
  if (validity.stepMismatch) return 'Please enter a whole number, without a comma or point.'
  if (validity.badInput) return 'Please enter a number.'
  if (validity.tooShort) return `Please enter at least ${minLength} characters.`
  return title || 'Please check this field.'
}

/** What is wrong with a field, right under it. The first one of a form gets the cursor. */
export function useProblem() {
  const [problem, setProblem] = useState<string | null>(null)
  return {
    problem,
    watch: {
      onInvalidCapture(event: FormEvent<HTMLElement>) {
        const field = event.target as Typed
        event.preventDefault()
        field.setAttribute('aria-invalid', 'true')
        setProblem(inWords(field))
        if (field.form?.querySelector(':invalid:not(fieldset)') === field) field.focus()
      },
      onInput(event: FormEvent<HTMLElement>) {
        ;(event.target as Typed).removeAttribute('aria-invalid')
        setProblem(null)
      }
    }
  }
}
