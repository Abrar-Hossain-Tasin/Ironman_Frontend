import { useRef, type FocusEvent, type SyntheticEvent } from 'react'

type TextField = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

const isField = (target: EventTarget): target is TextField =>
  target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || (target instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'submit', 'file', 'search'].includes(target.type))

/** Whether somebody has typed something in this box that is not saved. A field that is gone was saved, or is not needed any more. */
export function useTypedHere() {
  const before = useRef(new Map<TextField, string>())
  const remember = ({ target }: SyntheticEvent) => {
    if (isField(target) && !before.current.has(target)) before.current.set(target, target.value)
  }
  /** The first field can have the focus before anybody watches. At this moment its value before is still in the page. */
  const rememberLate = ({ target }: SyntheticEvent) => {
    if (isField(target) && !before.current.has(target)) before.current.set(target, target instanceof HTMLSelectElement ? '' : target.defaultValue)
  }
  return {
    watch: { onFocusCapture: remember as (event: FocusEvent) => void, onInputCapture: rememberLate },
    isTyped: () => [...before.current].some(([field, value]) => field.isConnected && field.value.trim() !== '' && field.value !== value)
  }
}
