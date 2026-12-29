let loaded: Promise<typeof import('@/sentry.browser')> | null = null

/** What reports errors to Sentry. Null: the shop has no account there, and then nothing of it is loaded. */
export function watcher() {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return null
  loaded ??= import('@/sentry.browser')
  return loaded
}

export function report(error: unknown) {
  void watcher()?.then((sentry) => sentry.captureException(error)).catch(() => {})
}
