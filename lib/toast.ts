import { toast as show } from 'sonner'
import { languageNow } from '@/lib/language'
import { say } from '@/lib/words/words'

const spoken = (text: string) => say(text, languageNow())

/** The red message on the screen, and since when. */
let red: { id: number | string; since: number } | null = null

/** What went wrong inside an open box. It stands there above its buttons: over the page it would lie on the title of the box. */
let inBox: string | null = null
let boxSince = 0
/** How many forms on the page have a place of their own for it, see components/ui/error-here. */
let places = 0
const listeners = new Set<() => void>()
function setInBox(text: string | null) {
  boxSince = Date.now()
  if (inBox === text) return
  inBox = text
  listeners.forEach((tell) => tell())
}
export const whenBoxErrorChanges = (tell: () => void) => (listeners.add(tell), () => void listeners.delete(tell))
export const boxErrorNow = () => inBox
export function takeErrors() {
  places++
  return () => {
    places--
    setInBox(null)
  }
}

/** Green and yellow ones, until they go by themselves. */
const quick = new Set<number | string>()
/** Somebody goes on to something else on the same page. */
export function clearMessages() {
  clearError()
  quick.forEach((id) => show.dismiss(id))
  quick.clear()
}

/**
 * A red message is about the last try. As soon as somebody goes on, it would speak about something that is right by now.
 *
 * @param younger so many milliseconds it stays in any case, because the same tap can have brought it up
 */
export function clearError(younger = 0) {
  if (Date.now() - boxSince >= younger) setInBox(null)
  if (!red || Date.now() - red.since < younger) return
  show.dismiss(red.id)
  red = null
}

/** Short messages, in the language of the person. */
export const toast = {
  success: (text: string) => {
    clearError()
    quick.add(show.success(spoken(text), { duration: 3000 }))
  },
  error: (text: string) => {
    clearError()
    if (places || document.querySelector('[aria-modal="true"]')) return setInBox(text)
    red = { id: show.error(spoken(text)), since: Date.now() }
  },
  warning: (text: string, how?: { id: string; position?: 'bottom-center' }) => {
    quick.add(show.warning(spoken(text), how))
  },

  /** Something that needs a tap of its own. It stays until then. */
  ready: (text: string, button: string, onTap: () => void) => show.success(spoken(text), { duration: Infinity, action: { label: spoken(button), onClick: onTap } })
}
