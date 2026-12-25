import { Fragment } from 'react'
import Link from 'next/link'
import { Spoken, SpokenLink } from './spoken'
import { spokenProps } from './spoken-props'

const quiet = new Set(['html', 'head', 'body', 'script', 'style', 'title', 'textarea', 'code'])
const letters = /[A-Za-z]/
const isText = (value: unknown) => typeof value === 'string' && letters.test(value)

/** Every element of a page comes through here. The ones that show text go on to {@link Spoken}, all others stay as they are. */
export function spoken(type: unknown, props: Record<string, unknown>): [unknown, Record<string, unknown>] {
  if ((type !== Link && type !== Fragment && typeof type !== 'string') || quiet.has(type as string) || props.translate === 'no' || props.dangerouslySetInnerHTML) return [type, props]
  const children = props.children
  const shows = isText(children) || (Array.isArray(children) && children.some(isText)) || spokenProps.some((name) => isText(props[name]))
  if (!shows) return [type, props]
  // A link comes from Next.js, where nobody asks for the language
  return type === Link ? [SpokenLink, { given: props }] : [Spoken, { tag: type === Fragment ? 'text' : type, given: props }]
}
