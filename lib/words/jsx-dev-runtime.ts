import { Fragment, jsxDEV as plain, type JSXSource } from 'react/jsx-dev-runtime'
import type { ElementType, Key } from 'react'
import { spoken } from './runtime'

export type { JSX } from 'react'
export { Fragment }

export function jsxDEV(type: ElementType, props: Record<string, unknown>, key: Key | undefined, many: boolean, source?: JSXSource, self?: unknown) {
  const [what, given] = spoken(type, props)
  return plain(what as ElementType, given, key, what === type && many, source, self)
}
