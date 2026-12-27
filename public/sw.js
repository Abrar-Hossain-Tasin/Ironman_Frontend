const CACHE_NAME = 'ironman-offline-v4'
const OFFLINE_URL = '/offline'
const FILES = ['/Ironman-logo.png', '/manifest.webmanifest']
const SHELL_URLS = [OFFLINE_URL, '/', ...FILES]
// The Home Screen leads to these. Without a sign-in the answer is another page, so they are kept when somebody opens them
const FIRST_PAGES = ['/customer/dashboard', '/delivery/dashboard']

/** For the time without internet. Not the sign-in page that came instead of another one, no error page and no download. */
async function keepPage(request, answer) {
  if (!answer.ok || answer.redirected || !answer.headers.get('content-type')?.startsWith('text/html')) return
  const cache = await caches.open(CACHE_NAME)
  await cache.put(request, answer)
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          event.waitUntil(keepPage(request, response.clone()))
          return response
        })
        .catch(async () => {
          const cached = await caches.match(request)
          return cached || caches.match(OFFLINE_URL)
        })
    )
    return
  }

  // From one page to the next the website asks only for the part that changes. Without internet it needs the whole page
  if (FIRST_PAGES.includes(url.pathname) && request.headers.has('RSC')) {
    event.waitUntil(fetch(url.pathname).then((page) => keepPage(url.pathname, page)).catch(() => {}))
    return
  }

  // Only files that are the same for everybody. An answer of the backend, or a part of a page, would never become new
  // again on this phone, and the next person who signs in on it would see it too.
  if (!url.pathname.startsWith('/_next/static/') && !FILES.includes(url.pathname)) return

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      const copy = response.clone()
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
      return response
    }))
  )
})
