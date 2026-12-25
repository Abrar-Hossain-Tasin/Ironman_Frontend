import { toast as show } from 'sonner'
import { languageNow } from '@/lib/language'
import { say } from '@/lib/words/words'

const spoken = (text: string) => say(text, languageNow())

/** Short messages, in the language of the person. */
export const toast = {
  success: (text: string) => show.success(spoken(text)),
  error: (text: string) => show.error(spoken(text)),
  warning: (text: string, how?: { id: string }) => show.warning(spoken(text), how)
}
