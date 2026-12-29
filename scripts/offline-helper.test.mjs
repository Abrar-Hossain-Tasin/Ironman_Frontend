// What public/sw.js keeps on the phone, and that it is started. The website and the backend may have one web address, so it sees every request.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { beforeEach } from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'

const SITE = 'https://shop.test'
const listeners = {}
let kept, first, fromInternet, given
const cache = { put: async (request) => kept.push(request.url ?? request), addAll: async (all) => first.push(...all), match: async (file) => file === '/_next/static/chunks/here.js', add: async (file) => kept.push(file) }
const caches = { match: async (place) => `kept ${place.url ?? place}`, keys: async () => [], open: async () => cache }
const self = { location: { origin: SITE }, addEventListener: (name, listener) => (listeners[name] = listener), skipWaiting() {} }
vm.runInNewContext(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), { self, caches, URL, fetch: async (request) => fromInternet(request) })

const answer = ({ ok = true, redirected = false, type = 'text/html; charset=utf-8', text = '' } = {}) => ({ ok, redirected, headers: new Headers({ 'content-type': type }), clone() { return this }, text: async () => text })
beforeEach(() => {
  ;[kept, first] = [[], []]
  fromInternet = () => answer()
})

/** Whether the helper answers, or leaves the request to the internet. Afterwards everything that it does is done. */
async function answers(path, { method = 'GET', mode = 'cors', headers = {} } = {}) {
  const work = []
  let answered = false
  listeners.fetch({ request: { url: SITE + path, method, mode, headers: new Headers(headers) }, waitUntil: (part) => work.push(part), respondWith: (part) => work.push(part) && (answered = true) })
  given = await work.find((part) => part)
  for (const part of work) await part
  return answered
}

for (const path of ['/api/v1/users/me', '/api/v1/orders/1', '/api/v1/auth/csrf', '/api/v1/photos/1']) {
  test(`an answer of the backend is always new: ${path}`, async () => assert.equal(await answers(path), false))
}
for (const path of ['/admin/dashboard?_rsc=1', '/delivery/dashboard?_rsc=1', '/?_rsc=1']) {
  test(`a part of a page is always new: ${path}`, async () => assert.equal(await answers(path, { headers: { RSC: '1' } }), false))
}
test('files that never change come from the phone', async () => assert.ok((await answers('/_next/static/chunks/1.js')) && (await answers('/Ironman-logo.png'))))
test('a page opens without internet', async () => assert.ok(await answers('/delivery/dashboard', { mode: 'navigate' })))
test('what changes something always goes to the backend', async () => assert.equal(await answers('/api/v1/auth/login', { method: 'POST' }), false))

test('a page that was opened is kept', async () => {
  await answers('/dashboard', { mode: 'navigate' })
  assert.deepEqual(kept, [`${SITE}/dashboard`])
})

for (const [what, instead] of Object.entries({ 'the sign-in page that came instead': { redirected: true }, 'an error page': { ok: false }, 'a download': { type: 'application/vnd.android.package-archive' } })) {
  test(`${what} is not kept`, async () => {
    fromInternet = () => answer(instead)
    await answers('/customer/dashboard', { mode: 'navigate' })
    await answers('/customer/dashboard?_rsc=1', { headers: { RSC: '1' } })
    assert.deepEqual(kept, [])
  })
}

test('the first page of a person is kept as a whole, also if only a part of it was asked for', async () => {
  await answers('/customer/dashboard?_rsc=1', { headers: { RSC: '1' } })
  await answers('/customer/profile?_rsc=1', { headers: { RSC: '1' } })
  assert.deepEqual(kept, ['/customer/dashboard'])
})

test('at a door without internet the page opens, whatever visit or step stands in its address', async () => {
  fromInternet = () => Promise.reject(new Error('no internet'))
  await answers('/delivery/dashboard?stop=1&step=count', { mode: 'navigate' })
  assert.equal(given, 'kept /delivery/dashboard')
  await answers('/admin/orders?state=open', { mode: 'navigate' })
  assert.equal(given, `kept ${SITE}/admin/orders?state=open`)
})

test('each page of the delivery man is kept once, with the files that are not on the phone yet', async () => {
  fromInternet = () => answer({ text: '<link href="/_next/static/css/a.css"><script src="/_next/static/chunks/here.js"></script><script src="/_next/static/chunks/new.js"></script>' })
  await answers('/delivery/dashboard?stop=1', { mode: 'navigate' })
  await answers('/delivery/waiting?_rsc=1', { headers: { RSC: '1' } })
  assert.deepEqual(kept, ['/delivery/dashboard', '/_next/static/css/a.css', '/_next/static/chunks/new.js', '/delivery/waiting', '/_next/static/css/a.css', '/_next/static/chunks/new.js'])
})

test('the logo is there without internet, a picture of somebody is not kept', async () => {
  assert.ok(await answers('/_next/image?url=%2FIronman-logo.png&w=384&q=75'))
  assert.equal(await answers('/_next/image?url=%2Fother.png&w=384&q=75'), false)
})

test('nothing that needs a sign-in is loaded ahead', async () => {
  await new Promise((done) => listeners.install({ waitUntil: (work) => work.then(done) }))
  assert.deepEqual(first, ['/offline', '/', '/Ironman-logo.png', '/manifest.webmanifest'])
})

for (const readyState of ['loading', 'complete']) {
  test(`the helper is started on a page that is ${readyState}`, async () => {
    const started = [], waiting = []
    const component = ts.transpileModule(readFileSync(new URL('../components/pwa-register.tsx', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText
    const page = { exports: {}, require: () => ({ useEffect: (run) => run() }), process: { env: { NODE_ENV: 'production' } }, document: { readyState }, window: { addEventListener: (name, run) => waiting.push(run) }, navigator: { serviceWorker: { register: async (file) => started.push(file) } } }
    vm.runInNewContext(component, page)
    page.exports.PwaRegister()
    // "load" comes only once
    if (readyState === 'loading') waiting.forEach((run) => run())
    assert.deepEqual(started, ['/sw.js'])
  })
}
