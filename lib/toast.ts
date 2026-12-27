import { toast as show } from 'sonner'
import { languageNow } from '@/lib/language'
import { say } from '@/lib/words/words'

const spoken = (text: string) => say(text, languageNow())

/** The red message on the screen, and since when. */
let red: { id: number | string; since: number } | null = null

/**
 * A red message is about the last try. As soon as somebody goes on, it would speak about something that is right by now.
 *
 * @param younger so many milliseconds it stays in any case, because the same tap can have brought it up
 */
export function clearError(younger = 0) {
  if (!red || Date.now() - red.since < younger) return
  show.dismiss(red.id)
  red = null
}

/** Short messages, in the language of the person. */
export const toast = {
  success: (text: string) => {
    clearError()
    show.success(spoken(text))
  },
  error: (text: string) => {
    clearError()
    red = { id: show.error(spoken(text)), since: Date.now() }
  },
  warning: (text: string, how?: { id: string }) => show.warning(spoken(text), how),
  /** Something that needs a tap of its own. It stays until then. */
  ready: (text: string, button: string, onTap: () => void) => show.success(spoken(text), { duration: Infinity, action: { label: spoken(button), onClick: onTap } })
}
