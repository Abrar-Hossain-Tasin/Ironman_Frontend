'use client'

import { createElement, isValidElement, type ReactNode } from 'react'
import { useLocale } from 'next-intl'
import { spokenProps } from './spoken-props'
import { mark, marks, say } from './words'

type Props = Record<string, unknown> & { children?: ReactNode }

/** All children of an element are one sentence, with elements in between. Only then the words can change their order. */
function sentence(children: ReactNode[], language: string): ReactNode[] {
  if (language !== 'bn' || !children.some((child) => typeof child === 'string')) return children
  const whole = children
    .map((child, index) => (typeof child === 'string' || typeof child === 'number' ? child : isValidElement(child) || Array.isArray(child) ? mark(index) : ''))
    .join('')
  const spoken = say(whole, language)
  if (spoken !== whole) return spoken.split(marks).map((part, index) => (index % 2 ? children[Number(part)] : part))
  return children.map((child) => (typeof child === 'string' ? say(child, language) : child))
}

/** An element that shows text, in the language of the person. */
export function Spoken({ tag, given }: { tag: string; given: Props }) {
  const language = useLocale()
  const { children, ...props } = given
  for (const name of spokenProps) {
    if (typeof props[name] === 'string') props[name] = say(props[name], language)
  }
  const all = Array.isArray(children) ? children : children === undefined ? [] : [children]
  return createElement(tag, props, ...sentence(all, language))
}
