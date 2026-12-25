import { Fragment, jsx as plain, jsxs as plainMany } from 'react/jsx-runtime'
import type { ElementType, Key } from 'react'
import { spoken } from './runtime'

export type { JSX } from 'react'
export { Fragment }

export function jsx(type: ElementType, props: Record<string, unknown>, key?: Key) {
  const [what, given] = spoken(type, props)
  return plain(what as ElementType, given, key)
}

export function jsxs(type: ElementType, props: Record<string, unknown>, key?: Key) {
  const [what, given] = spoken(type, props)
  return what === type ? plainMany(type, given, key) : plain(what as ElementType, given, key)
}
