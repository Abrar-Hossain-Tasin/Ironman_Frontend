// The landing page: when the news open by themselves, and what stands there if something is missing.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { beforeEach } from 'node:test'
import ts from 'typescript'

const compiled = (file) => ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/^import .*$/gm, '')
/** The same file for the website and for the app. */
const load = (isApp) => import(`data:text/javascript,${encodeURIComponent(`const API_URL = '/api', endpoints = {}, isApp = ${isApp}, today = () => globalThis.shopDay
${compiled('../lib/memory.ts')}
${compiled('../lib/landing.ts')}`)}`)
const [website, app] = [await load(false), await load(true)]

const HOUR = 3_600_000
const sale = { id: 'sale', kind: 'sale', title: null, titleBn: 'ছাড়', text: null, textBn: 'সব কাপড়ে', pictureId: null, couponCode: null, lastDay: '2026-01-10', opens: true, changedAt: '2026-01-05T04:00:00Z' }
const kept = new Map()
const memory = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) }

beforeEach((t) => {
  kept.clear()
  globalThis.localStorage = memory
  globalThis.shopDay = '2026-01-05'
  t.mock?.timers.reset()
})

test('the box opens once for each visit to the website', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000_000_000 })
  assert.deepEqual(website.unseen([sale]), [sale])
  website.markSeen([sale])
  assert.deepEqual(website.unseen([sale]), [])
  t.mock.timers.tick(3 * HOUR)
  assert.deepEqual(website.unseen([sale]), [])
  t.mock.timers.tick(2 * HOUR)
  assert.deepEqual(website.unseen([sale]), [sale])
})

test('in the app it opens only once for each announcement', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000_000_000 })
  assert.deepEqual(app.unseen([sale]), [sale])
  app.markSeen([sale])
  t.mock.timers.tick(30 * 24 * HOUR)
  assert.deepEqual(app.unseen([sale]), [])
})

test('after a change it opens again, and beside a new one the old one stays closed', () => {
  website.markSeen([sale])
  const changed = { ...sale, changedAt: '2026-01-05T09:00:00Z' }
  const other = { ...sale, id: 'other' }
  assert.deepEqual(website.unseen([changed]), [changed])
  assert.deepEqual(website.unseen([other, sale]), [other])
})

test('one that only has a line never opens by itself', () => assert.deepEqual(website.unseen([{ ...sale, opens: false }]), []))

test('a page that stayed open overnight shows nothing that is over', () => {
  globalThis.shopDay = '2026-01-10'
  assert.ok(website.stillRuns(sale))
  globalThis.shopDay = '2026-01-11'
  assert.ok(!website.stillRuns(sale))
  assert.ok(website.stillRuns({ ...sale, lastDay: null }))
})

test('a browser that remembers nothing still shows the page and the news', () => {
  const blocked = () => {
    throw new Error('The operation is insecure')
  }
  globalThis.localStorage = { getItem: blocked, setItem: blocked }
  website.markSeen([sale])
  assert.deepEqual(website.unseen([sale]), [sale])
})

test('the banner of the app has the offers that still run, and the hero only while the office shows it', () => {
  const slide = { id: 'slide', title: null, titleBn: 'শিরোনাম', pictureId: null }
  const landing = { heroShown: true, slides: [slide, { ...slide, id: 'design', titleBn: null, pictureId: 'p' }, { ...slide, id: 'empty', titleBn: null }], announcements: [sale, { ...sale, id: 'over', lastDay: '2026-01-04' }, { ...sale, id: 'notice', kind: 'notice' }] }
  const ids = ({ offers, slides }) => [offers.map((one) => one.id), slides.map((one) => one.id)]
  assert.deepEqual(ids(app.bannersOf(landing)), [['sale'], ['slide', 'design']])
  assert.deepEqual(ids(app.bannersOf({ ...landing, heroShown: false })), [['sale'], []])
})

test('without English the Bangla is shown', () => {
  assert.deepEqual(website.written(sale, 'en'), { title: 'ছাড়', text: 'সব কাপড়ে' })
  assert.deepEqual(website.written({ ...sale, title: 'Sale' }, 'en'), { title: 'Sale', text: 'সব কাপড়ে' })
  assert.deepEqual(website.written({ ...sale, title: 'Sale' }, 'bn'), { title: 'ছাড়', text: 'সব কাপড়ে' })
})

test('a design of the shop may have words in one language, or none at all', () => {
  const design = { ...sale, titleBn: null, textBn: null, wholePicture: true }
  assert.deepEqual(website.written(design, 'bn'), { title: null, text: null })
  assert.deepEqual(website.written(design, 'en'), { title: null, text: null })
  assert.deepEqual(website.written({ ...design, title: 'Sale' }, 'bn'), { title: 'Sale', text: null })
})

test('the prices stand in the order of the office, and what has no price is left out', () => {
  const [wash, iron] = [{ id: 'w', name: 'Wash' }, { id: 'i', name: 'Iron' }]
  const [shirt, saree] = [{ id: 's', name: 'Shirt' }, { id: 'a', name: 'Saree' }]
  const pricing = [{ serviceCategoryId: 'i', clothingTypeId: 's', price: 8 }, { serviceCategoryId: 'w', clothingTypeId: 'a', price: 60 }, { serviceCategoryId: 'w', clothingTypeId: 's', price: 10 }, { serviceCategoryId: 'gone', clothingTypeId: 's', price: 1 }]
  assert.deepEqual(website.pricesOf({ categories: [wash, iron], clothingTypes: [shirt, saree], pricing }).map(({ work, cloth, price }) => [work.name, cloth.name, price]), [
    ['Wash', 'Shirt', 10], ['Wash', 'Saree', 60], ['Iron', 'Shirt', 8]
  ])
})

test('a part of the town is named only once', () => {
  assert.deepEqual(website.townsOf(['Bashundhara R/A, Block A to D', 'Bashundhara R/A, Block E to H', 'Banani', 'Mirpur, Section 10, Block C']), [
    'Bashundhara R/A: Block A to D · Block E to H', 'Banani', 'Mirpur: Section 10, Block C'
  ])
})

test('the lowest price is in the short list, because "From" stands above it', () => {
  const list = (...prices) => prices.map((price) => ({ price }))
  const short = (...prices) => website.shortPrices(list(...prices), 3).map((one) => one.price)
  assert.deepEqual(short(40, 60, 30, 10, 20), [40, 60, 10])
  assert.deepEqual(short(40, 10, 30, 10, 20), [40, 10, 30]) // it is there already
  assert.deepEqual(short(40, 10), [40, 10])
  assert.deepEqual(short(), [])
})

test('the office hears why customers do not see a slide', () => {
  const slides = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => ({ id, active: id !== 'a' }))
  const why = (id, page = {}, active = true) => website.whySlideHidden({ id, active }, { heroShown: true, heroMoves: true, slides, ...page })
  assert.equal(why('b'), null)
  assert.equal(why('b', {}, false), 'off')
  assert.equal(why('b', { heroShown: false }), 'heroOff')
  assert.equal(why('b', { heroMoves: false }), null) // the one before it is off
  assert.equal(why('c', { heroMoves: false }), 'notFirst')
  assert.equal(why('a', { heroMoves: false }), null) // switched on in the form, it is the first
  assert.equal(why('g'), null)
  assert.equal(why('new'), 'tooMany') // six are active already, and a new one comes last
  assert.equal(why('new', { slides: [] }), null)
})

test('the office hears why customers do not see an announcement', () => {
  const why = (more) => website.whyNewsHidden({ active: true, firstDay: '2026-01-05', lastDay: '2026-01-05', ...more })
  assert.equal(why({}), null)
  assert.equal(why({ lastDay: null }), null)
  assert.equal(why({ active: false }), 'off')
  assert.equal(why({ firstDay: '2026-01-01', lastDay: '2026-01-04' }), 'over')
  assert.equal(why({ firstDay: '2026-01-06', lastDay: null }), 'coming')
})
