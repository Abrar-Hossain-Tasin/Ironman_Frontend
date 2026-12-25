// What public/sw.js keeps on the phone. The website and the backend may have one web address, so it sees every request.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const SITE = 'https://shop.test'
const listeners = {}
const kept = { match: async () => 'kept', keys: async () => [], open: async () => ({ put() {}, addAll: async () => {} }) }
const self = { location: { origin: SITE }, addEventListener: (name, listener) => (listeners[name] = listener) }
vm.runInNewContext(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), { self, caches: kept, URL, fetch: async () => ({ clone() {} }) })

/** Whether the helper answers, or leaves the request to the internet. */
function answers(path, { method = 'GET', mode = 'cors' } = {}) {
  let answered = false
  listeners.fetch({ request: { url: SITE + path, method, mode }, respondWith: () => (answered = true) })
  return answered
}

for (const path of ['/api/v1/users/me', '/api/v1/orders/1', '/api/v1/auth/csrf', '/api/v1/photos/1']) {
  test(`an answer of the backend is always new: ${path}`, () => assert.equal(answers(path), false))
}
for (const path of ['/admin/dashboard?_rsc=1', '/delivery/dashboard?_rsc=1', '/?_rsc=1']) {
  test(`a part of a page is always new: ${path}`, () => assert.equal(answers(path), false))
}
test('files that never change come from the phone', () => assert.ok(answers('/_next/static/chunks/1.js') && answers('/Ironman-logo.png')))
test('a page opens without internet', () => assert.ok(answers('/delivery/dashboard', { mode: 'navigate' })))
test('what changes something always goes to the backend', () => assert.equal(answers('/api/v1/auth/login', { method: 'POST' }), false))
