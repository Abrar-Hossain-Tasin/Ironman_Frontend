// Where a tap on a message leads, for every kind of person, on the website and in the app.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8')
const compiled = (file) => ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/^import .*$/gm, '')
const load = (text) => import(`data:text/javascript,${encodeURIComponent(text)}`)
/** The same files for the website and for the app. */
const pages = (isApp) => load(`const isApp = ${isApp}\n${compiled('../lib/menu.ts')}\n${compiled('../lib/message-page.ts')}`)
const [website, app] = [await pages(false), await pages(true)]
const { wantedPage, thisPage, withWish } = await load(`${compiled('../lib/own-page.ts')}\n${compiled('../lib/wanted-page.ts')}`)
/** What the server of the website says to an address, for somebody who is not signed in. */
const { proxy } = await load(`const NextResponse = { redirect: (url) => url.pathname + url.search, next: () => null }\n${compiled('../lib/own-page.ts')}\n${compiled('../proxy.web.ts')}`)
const server = (address) => {
  const nextUrl = Object.assign(new URL(address, 'http://shop.test'), { clone: () => new URL(address, 'http://shop.test') })
  return proxy({ headers: new Headers(), cookies: new Map(), nextUrl })
}

const customer = { rights: ['BOOK', 'SEE_ORDER'] }
const deliveryMan = { rights: ['DELIVER', 'OWN_PAY'] }
const shiftLead = { rights: ['SHOP_WORK', 'LEAD_SHOP', 'PACK'] }
const ironer = { rights: ['SHOP_WORK', 'IRON'] }
const operations = { rights: ['SEE_ALL_ORDERS', 'PLAN_WORK', 'CLAIMS', 'CUSTOMERS'] }
const accounts = { rights: ['SEE_ALL_ORDERS', 'REFUNDS', 'CHECK_PAYMENTS', 'CASH', 'SEE_PAY', 'SEE_MONEY'] }
const owner = { role: 'owner', rights: ['SEE_ALL_ORDERS', 'DECIDE', 'PLAN_WORK', 'CLAIMS', 'REFUNDS', 'CHECK_PAYMENTS', 'CASH', 'SEE_PAY', 'SEE_MONEY', 'DELIVER', 'SHOP_WORK', 'LEAD_SHOP'] }
const order = '5b7c'
/** The app is built from page.tsx and page.app.tsx, see next.config.mjs. */
const isInTheApp = (page) => ['page.tsx', 'page.app.tsx'].some((file) => existsSync(new URL(`../app${page.split('?')[0]}/${file}`, import.meta.url)))

test('a customer comes to the order', () => {
  for (const kind of ['booked', 'near', 'question', 'refund', 'answer', null]) {
    assert.equal(website.messagePage({ kind, order }, customer), '/customer/orders/5b7c')
    assert.equal(app.messagePage({ kind, order }, customer), '/customer/orders/view?id=5b7c')
  }
  assert.equal(website.messagePage({ kind: 'account', order: null }, customer), '/customer/profile')
})

test('news say everything themselves, for everybody', () => {
  for (const person of [customer, deliveryMan, ironer, owner]) assert.equal(website.messagePage({ kind: 'news', order: null }, person), null)
})

test('the office comes to the list where it has to do something', () => {
  assert.equal(website.messagePage({ kind: 'decide', order }, owner), '/decisions?order=5b7c')
  assert.equal(website.messagePage({ kind: 'decide', order: null }, owner), '/decisions')
  assert.equal(website.messagePage({ kind: 'pay_later', order }, owner), '/decisions?order=5b7c')
  assert.equal(website.messagePage({ kind: 'complaint', order }, operations), '/admin/issues?order=5b7c')
  assert.equal(website.messagePage({ kind: 'give_back', order }, accounts), '/admin/refunds?order=5b7c')
  assert.equal(website.messagePage({ kind: 'to_check', order }, accounts), '/admin/payments?order=5b7c')
  assert.equal(website.messagePage({ kind: 'staff_pay', order: null }, accounts), '/admin/wages')
  assert.equal(website.messagePage({ kind: 'visits', order: null }, operations), '/admin/assignments')
  assert.equal(website.messagePage({ kind: 'late_tap', order }, operations), '/admin/phones?order=5b7c')
  // The way of the day is only for the owner. The office sees the map of now
  assert.equal(website.messagePage({ kind: 'no_place', order: null }, operations), '/admin/assignments')
  assert.equal(website.messagePage({ kind: 'no_place', order: null }, { ...owner, rights: [...owner.rights, 'SEE_WAYS'] }), '/admin/ways')
})

test('without a right for that list, and for everything else, the office comes to the order', () => {
  assert.equal(website.messagePage({ kind: 'pay_later', order }, operations), '/admin/orders/5b7c')
  assert.equal(website.messagePage({ kind: 'new_time', order }, operations), '/admin/orders/5b7c')
  assert.equal(website.messagePage({ kind: null, order }, owner), '/admin/orders/5b7c')
  assert.equal(website.messagePage({ kind: 'visits', order: null }, accounts), null)
})

test('in the app every message of the office opens a page of the app, and never the website', () => {
  const kinds = [...read('../../Ironman_Backend/src/main/java/com/ironman/model/MessageKind.java').matchAll(/^ {2}([a-z]\w+)\("/gm)].map((one) => one[1]).filter((kind) => kind !== 'news')
  assert.ok(kinds.length > 10, kinds.join())
  for (const [name, person] of Object.entries({ owner, operations, accounts })) {
    for (const kind of [...kinds, null]) {
      const page = app.messagePage({ kind, order }, person)
      assert.ok(page, `${name}, ${kind}`)
      assert.ok(isInTheApp(page), `${name}, ${kind}: ${page} is not in the app`)
    }
  }
  assert.equal(app.messagePage({ kind: null, order }, owner), '/admin/orders/view?id=5b7c')
  assert.equal(app.messagePage({ kind: 'complaint', order }, operations), '/admin/issues?order=5b7c')
})

test('every page in the menu of the office is in the app', () => {
  const all = [...compiled('../lib/menu.ts').matchAll(/href: '([^']+)'/g)].map((one) => one[1])
  assert.ok(all.length > 25)
  for (const page of [...all, app.officeOrderPage('1'), app.customerPage('1')]) assert.ok(isInTheApp(page), page)
})

test('the people who do the work come to their own list', () => {
  assert.equal(app.messagePage({ kind: 'visits', order }, deliveryMan), '/delivery/dashboard?order=5b7c')
  assert.equal(app.messagePage({ kind: 'visits', order: null }, deliveryMan), '/delivery/dashboard')
  assert.equal(app.messagePage({ kind: 'cash', order: null }, deliveryMan), '/delivery/cash')
  assert.equal(app.messagePage({ kind: 'ironing', order }, ironer), '/worker/dashboard?order=5b7c')
  // About a single piece: this one, and not only the list
  for (const kind of ['ironing', 'stain']) assert.equal(app.messagePage({ kind, order, piece: '9a1f' }, kind === 'stain' ? shiftLead : ironer), '/worker/dashboard?piece=9a1f')
  assert.equal(website.messagePage({ kind: 'stain', order, piece: null }, shiftLead), '/worker/dashboard?order=5b7c')
  assert.equal(app.messagePage({ kind: 'stopped', order }, shiftLead), '/worker/dashboard?order=5b7c')
  assert.equal(app.messagePage({ kind: 'booked', order }, shiftLead), null)
  for (const person of [deliveryMan, ironer, operations]) assert.equal(app.messagePage({ kind: 'wage', order: null }, person), '/account')
})

test('the wish to see one message survives the sign-in, and never leads to another website', () => {
  const at = (search) => (globalThis.window = { location: { search } })
  at('?open=5b7c-11')
  assert.equal(thisPage('/notifications'), '/notifications?open=5b7c-11')
  const login = withWish('/login', thisPage('/notifications'))
  assert.equal(login, '/login?next=/notifications%3Fopen%3D5b7c-11')
  at(login.slice('/login'.length))
  assert.equal(wantedPage(), '/notifications?open=5b7c-11')

  at('?from=2026-01-01&until=2026-01-31')
  assert.equal(thisPage('/admin/reports'), '/admin/reports')
  assert.equal(withWish('/login', '/admin/reports'), '/login?next=/admin/reports')
  for (const wrong of ['//elsewhere.com', 'https://elsewhere.com', '/a?next=//elsewhere.com', '/notifications?open=1%262', '/\\elsewhere.com']) {
    at(`?next=${encodeURIComponent(wrong)}`)
    assert.equal(wantedPage(), null, wrong)
  }
})

test('the server of the website keeps the wish too, when a link of an e-mail is opened signed out', () => {
  const at = (search) => (globalThis.window = { location: { search } })
  const login = server('/notifications?open=5b7c-11')
  at(login.slice('/login'.length))
  assert.equal(login, '/login?next=%2Fnotifications%3Fopen%3D5b7c-11')
  assert.equal(wantedPage(), '/notifications?open=5b7c-11')
  assert.equal(server('/admin/reports?from=2026-01-01&until=2026-01-31'), '/login?next=%2Fadmin%2Freports')
  assert.equal(server('/customer/orders/5b7c'), '/login?next=%2Fcustomer%2Forders%2F5b7c')
  assert.equal(server('/pricing'), null)
})
