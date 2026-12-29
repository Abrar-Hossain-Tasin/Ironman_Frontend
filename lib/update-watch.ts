import { registerPlugin } from '@capacitor/core'
import { appVersion, isFromWebsite, releaseFile, updatePage } from '@/lib/app-update'
import { languageNow } from '@/lib/language'
import { say } from '@/lib/words/words'

type Plugin = {
  /** From now on the phone looks once a day by itself, also when the app is closed. Android asks once whether it may say so. */
  watch(words: { file: string; page: string; version: string; title: string; text: string; channel: string }): Promise<void>
}

/** The Android side is UpdateWatch.java. Only files of the app may use it. */
const updateWatch = registerPlugin<Plugin>('UpdateWatch')

export async function watchWhileClosed(): Promise<void> {
  if (!isFromWebsite) return
  const language = languageNow()
  return updateWatch.watch({
    file: releaseFile,
    page: updatePage,
    version: appVersion,
    title: say('A new version of the app is ready', language),
    text: say('Tap here to update. You stay signed in.', language),
    channel: say('New versions of the app', language)
  })
}
