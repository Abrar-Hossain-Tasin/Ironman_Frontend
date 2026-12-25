'use client'

import { createElement, Fragment, useSyncExternalStore, type ElementType, type ReactNode } from 'react'
import Link from 'next/link'
import { useLocale } from 'next-intl'
import { namesLearned, whenNamesChange } from './names'
import { spokenProps } from './spoken-props'
import { mark, marks, say } from './words'

type Props = Record<string, unknown> & { children?: ReactNode }

const isPlain = (child: unknown) => typeof child === 'string' || typeof child === 'number' || child === null || child === undefined || typeof child === 'boolean'
const onlyText = (child: unknown) => (typeof child === 'string' || typeof child === 'number' ? String(child) : '')

/** All children of an element are one sentence, with elements in between. Only then the words can change their order. */
function sentence(given: ReactNode[], language: string): ReactNode[] {
  // Text that a component has got from outside comes as a list in the list
  const children = given.map((child) => (Array.isArray(child) && child.every(isPlain) ? child.map(onlyText).join('') : child))
  if (language !== 'bn' || !children.some((child) => typeof child === 'string')) return children
  const whole = children
    // Elements of a server page are not always "valid elements" yet, but they are objects
    .map((child, index) => (typeof child === 'string' || typeof child === 'number' ? child : child && typeof child === 'object' ? mark(index) : ''))
    .join('')
  const spoken = say(whole, language)
  if (spoken !== whole) return spoken.split(marks).map((part, index) => (index % 2 ? children[Number(part)] : part))
  return children.map((child) => (typeof child === 'string' ? say(child, language) : child))
}

/** An element that shows text, in the language of the person. */
export function Spoken({ tag, given }: { tag: ElementType; given: Props }) {
  const language = useLocale()
  useSyncExternalStore(whenNamesChange, namesLearned, () => 0)
  const { children, ...props } = given
  for (const name of spokenProps) {
    if (typeof props[name] === 'string') props[name] = say(props[name], language)
  }
  const all = Array.isArray(children) ? children : children === undefined ? [] : [children]
  return createElement(tag === 'text' ? Fragment : tag, props, ...sentence(all, language))
}

export function SpokenLink({ given }: { given: Props }) {
  return createElement(Spoken, { tag: Link, given })
}
