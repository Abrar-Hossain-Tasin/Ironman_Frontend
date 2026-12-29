import type { Metadata } from 'next'
import { languageOnServer } from '@/lib/language-server'
import { say } from '@/lib/words/words'

/** Title and description of a public page in the language of the reader, so that a search engine finds them in the source. The app takes page-meta.app.ts. */
export const pageMeta = (title: string, description?: string) => async (): Promise<Metadata> => {
  const language = await languageOnServer()
  return { title: say(title, language), ...(description ? { description: say(description, language) } : {}) }
}
