// Three small rules that people rely on: what is to collect, where the cash is, and which numbers look like a slip.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const load = (name) => {
  const source = readFileSync(new URL(`../lib/${name}.ts`, import.meta.url), 'utf8')
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/^import .*$/gm, '')
  return import(`data:text/javascript,${encodeURIComponent(compiled)}`)
}
const { toCollect } = await load('to-collect')
const { cashOnItsWay } = await load('cash-place')
const { isPeriod, paidFromNames } = await load('money')
const { isUnusual } = await load('usual-numbers')
const { toldAbout } = await load('claims')
const { isFull } = await load('full')
const { wholeTimes } = await load('days')
const { orderLabel } = await load('orders')

test('money to collect is only what he can get at a door today', () => {
  const door = (more) => ({ stop: { kind: 'delivery' }, canBegin: true, payLater: false, due: 100, ...more })
  assert.equal(toCollect([door(), door({ due: 40 })]), 140)
  assert.equal(toCollect([door(), door({ canBegin: false })]), 100, 'a parcel that is still in the shop')
  assert.equal(toCollect([door({ payLater: true }), door({ stop: { kind: 'pickup' } })]), 0)
})

test('cash is only in the shop when it is in the shop', () => {
  const place = (cashIsWith, state = 'received') => cashOnItsWay({ state, cashIsWith })
  assert.equal(place('with Sohel'), 'With the delivery man')
  assert.equal(place('in the envelope of Sohel'), 'In an envelope, not counted')
  assert.equal(place('in the shop'), null)
  assert.equal(place('in the shop, counted by Rashed'), null)
  assert.equal(place(null), null, 'bKash')
  assert.equal(place('with Sohel', 'struck_out'), null)
})

test('a number that looks like a slip is asked about', () => {
  assert.ok(isUnusual('claimHours', 1, 48))
  assert.ok(isUnusual('sameDayValue', 300, 50, true))
  assert.ok(!isUnusual('sameDayValue', 300, 200, false), 'in taka it is a price')
  assert.ok(isUnusual('extraTripCharge', 4000, 60))
  assert.ok(isUnusual('deliveryCharge', 6, 60), 'a digit is missing')
  assert.ok(!isUnusual('deliveryCharge', 80, 60))
  assert.ok(!isUnusual('deliveryCharge', 0, 60), 'free is a decision')
  assert.ok(!isUnusual('claimHours', 72, 48))
})

test('an expense says where the money was taken from, and the days of a wage can be read in Bangla', () => {
  assert.equal(paidFromNames.shop_cash, 'Paid from the shop’s cash')
  assert.ok(isPeriod('1 Dec 2026 to 29 Dec 2026'))
  assert.ok(isPeriod('1 Sept 2026 to 30 Sept 2026'))
  assert.ok(!isPeriod('Soap for 1 Dec 2026'))
})

test('nothing is left to report when every piece of the line has a report', () => {
  const [one, two] = [{ id: 'suit', quantity: 1, pieces: 1 }, { id: 'shirt', quantity: 2, pieces: 2 }]
  const report = (itemId, withdrawn = null) => ({ itemId, withdrawn })
  assert.equal(toldAbout(one, []), 'nothing')
  assert.equal(toldAbout(one, [report('shirt'), report(null)]), 'nothing')
  assert.equal(toldAbout(one, [report('suit')]), 'all')
  assert.equal(toldAbout(one, [report('suit', 'It was found')]), 'nothing')
  assert.equal(toldAbout(two, [report('shirt')]), 'some')
  assert.equal(toldAbout(two, [report('shirt'), report('shirt')]), 'all')
  assert.equal(toldAbout({ ...two, pieces: 3 }, [report('shirt'), report('shirt')]), 'some') // one more was found in the bag
})

test('a field that takes no further smile is full, also with one letter free', () => {
  assert.ok(!isFull('a'.repeat(299), 300))
  assert.ok(isFull('a'.repeat(300), 300))
  assert.ok(isFull('a' + '😀'.repeat(149), 300))
  assert.ok(!isFull('😀'.repeat(149), 300), 'one more fits')
})

test('no line breaks inside of a time, in both languages', () => {
  assert.equal(wholeTimes('Return tomorrow, 2 pm – 4 pm'), 'Return tomorrow, 2\u00a0pm\u00a0–\u00a04\u00a0pm')
  assert.equal(wholeTimes('ফেরত আগামীকাল, দুপুর 2টা – বিকাল 4টা'), 'ফেরত আগামীকাল, দুপুর\u00a02টা\u00a0–\u00a0বিকাল\u00a04টা')
  assert.equal(wholeTimes('Return tomorrow'), 'Return tomorrow')
})

test('the head of the order says the same as the card of the visit', () => {
  const order = (status, pickup, delivery = 'planned') => ({ status, stopped: null, pickup: { state: pickup }, delivery: { state: delivery } })
  assert.equal(orderLabel(order('on_the_way_to_pickup', 'on_the_way')), 'On the way for pickup')
  assert.equal(orderLabel(order('on_the_way_to_pickup', 'arrived')), 'At the door')
  assert.equal(orderLabel(order('out_for_delivery', 'done', 'on_the_way')), 'Out for delivery')
  assert.equal(orderLabel(order('out_for_delivery', 'done', 'arrived')), 'At the door')
  assert.equal(orderLabel(order('out_for_delivery', 'done', 'nobody_home')), 'Goes back to the shop')
})
