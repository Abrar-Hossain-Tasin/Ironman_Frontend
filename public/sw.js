const CACHE_NAME = 'ironman-offline-v5'
const OFFLINE_URL = '/offline'
const FILES = ['/Ironman-logo.png', '/manifest.webmanifest']
const SHELL_URLS = [OFFLINE_URL, '/', ...FILES]
// The Home Screen leads to these. Without a sign-in the answer is another page, so they are kept when somebody opens them
// The delivery man needs all of his pages at doors without internet. Each is kept once, whatever stands behind the "?" of its address
const FIRST_PAGES = ['/customer/dashboard', '/delivery/dashboard', '/delivery/waiting', '/delivery/cash']
/** Under which address a page is kept. */
const placeOf = (request, url) => (FIRST_PAGES.includes(url.pathname) ? url.pathname : request)
/** The small copies of these pictures that Next.js makes. */
const isPicture = (url) => url.pathname === '/_next/image' && FILES.includes(url.searchParams.get('url'))

/** For the time without internet. Not the sign-in page that came instead of another one, no error page and no download. */
async function keepPage(place, answer) {
  if (!answer.ok || answer.redirected || !answer.headers.get('content-type')?.startsWith('text/html')) return
  const cache = await caches.open(CACHE_NAME)
  const text = FIRST_PAGES.includes(place) ? await answer.clone().text() : ''
  await cache.put(place, answer)
  // Without its files a page that nobody has opened yet would stay empty
  const files = new Set(text.match(/\/_next\/static\/[\w./~()[\]%@-]+\.(?:js|css|woff2)/g))
  await Promise.all([...files].map(async (file) => (await cache.match(file)) || cache.add(file).catch(() => {})))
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
          event.waitUntil(keepPage(placeOf(request, url), response.clone()))
          return response
        })
        .catch(async () => {
          const cached = await caches.match(placeOf(request, url))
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
  if (!url.pathname.startsWith('/_next/static/') && !FILES.includes(url.pathname) && !isPicture(url)) return

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      const copy = response.clone()
      if (response.ok) event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)))
      return response
    }))
  )
})
