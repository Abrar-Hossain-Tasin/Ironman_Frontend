import { watcher } from '@/lib/watcher'

// Begins with the page, so that an error is reported from the first moment on
void watcher()

export function onRouterTransitionStart(url: string, type: 'push' | 'replace' | 'traverse') {
  void watcher()?.then((sentry) => sentry.captureRouterTransitionStart(url, type)).catch(() => {})
}
