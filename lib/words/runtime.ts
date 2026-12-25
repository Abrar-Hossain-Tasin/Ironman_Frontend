import { Spoken } from './spoken'
import { spokenProps } from './spoken-props'

const quiet = new Set(['html', 'head', 'body', 'script', 'style', 'title', 'textarea', 'code'])
const letters = /[A-Za-z]/
const isText = (value: unknown) => typeof value === 'string' && letters.test(value)

/** Every element of a page comes through here. The ones that show text go on to {@link Spoken}, all others stay as they are. */
export function spoken(type: unknown, props: Record<string, unknown>): [unknown, Record<string, unknown>] {
  if (typeof type !== 'string' || quiet.has(type) || props.translate === 'no' || props.dangerouslySetInnerHTML) return [type, props]
  const children = props.children
  const shows = isText(children) || (Array.isArray(children) && children.some(isText)) || spokenProps.some((name) => isText(props[name]))
  return shows ? [Spoken, { tag: type, given: props }] : [type, props]
}
