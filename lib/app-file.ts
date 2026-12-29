/** The Android app on this website, see next.config.mjs. Null: no app file lies there, so no page speaks of it. */
export const appFile = process.env.NEXT_PUBLIC_APP_FILE_VERSION
  ? { address: '/ironman.apk', version: process.env.NEXT_PUBLIC_APP_FILE_VERSION, size: process.env.NEXT_PUBLIC_APP_FILE_SIZE ?? '' }
  : null

/** The window of Facebook and the like loads no app files. */
export const isInsideAnotherApp = (agent: string) => /FBAN|FBAV|FB_IAB|Instagram|; wv\)/.test(agent)
