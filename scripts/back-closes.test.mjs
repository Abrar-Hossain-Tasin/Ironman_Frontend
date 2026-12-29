// "Back" of the browser with open boxes, tried with a small history like the one of a browser.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { beforeEach } from 'node:test'
import ts from 'typescript'

const compiled = ts.transpileModule(readFileSync(new URL('../lib/back-closes.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const { backCloses } = await import(`data:text/javascript,${encodeURIComponent(compiled)}`)

let steps, at, listener, open, shown
const browser = {
  addEventListener: (_, then) => (listener = then),
  location: { get pathname() { return steps[at].page }, search: '' },
  history: {
    get state() { return steps[at].state },
    pushState: (state, _, page = steps[at].page) => { steps = [...steps.slice(0, at + 1), { page, state }]; at++ },
    replaceState: (state, _, page = steps[at].page) => { steps[at] = { page, state } },
    back: () => { if (at > 0) { at--; listener() } }
  }
}
const { history } = browser
const goTo = (page) => history.pushState({ own: true }, '', page)
/** A box that "Back" closes. */
const box = (name) => {
  shown.push(name)
  const closed = open(() => close())
  const close = () => (shown.splice(shown.indexOf(name), 1), closed())
  return close
}
beforeEach(() => {
  ;[steps, at, shown] = [[{ page: '/start', state: { own: true } }], 0, []]
  goTo('/staff')
  open = backCloses(browser)
})

test('back closes the box, and only the next one leaves the page', () => {
  box('form')
  history.back()
  assert.deepEqual([shown, browser.location.pathname], [[], '/staff'])
  history.back()
  assert.equal(browser.location.pathname, '/start')
})

test('with a box in a box the inner one is closed first', () => {
  box('outer')
  box('inner')
  history.back()
  assert.deepEqual(shown, ['outer'])
  history.back()
  assert.deepEqual([shown, browser.location.pathname], [[], '/staff'])
})

test('a box that stays, to ask about what is typed, does not lose the page with the next back', () => {
  let asked = 0
  open(() => asked++)
  history.back()
  history.back()
  history.back()
  assert.deepEqual([asked, browser.location.pathname], [3, '/staff'])
})

test('a box that was closed in another way costs no extra back', () => {
  for (let i = 0; i < 3; i++) box('form')()
  assert.equal(browser.location.pathname, '/staff')
  history.back()
  assert.equal(browser.location.pathname, '/start')
})

test('a link in a box opens its page, and back leads to the page with the box, then before it', () => {
  box('menu')()
  goTo('/orders')
  history.back()
  assert.equal(browser.location.pathname, '/staff')
  history.back()
  assert.equal(browser.location.pathname, '/start')
})

test('what Next.js writes into the history stays there', () => {
  box('form')
  assert.equal(steps[1].state.own, true)
})

test('a filter that the page keeps with its entry is there while a box is open, and after it', () => {
  browser.history.replaceState({ ...steps[at].state, filter: { show: 'late' } }, '')
  const close = box('pieces')
  assert.deepEqual(steps[at].state.filter, { show: 'late' })
  close()
  assert.deepEqual(steps[at].state.filter, { show: 'late' })
})

test('the page was loaded again while a box was open', () => {
  box('form')
  shown = []
  open = backCloses(browser)
  history.back()
  assert.equal(browser.location.pathname, '/start')
})
