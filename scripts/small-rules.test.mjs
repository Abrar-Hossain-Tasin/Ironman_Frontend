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
const { isUnusual } = await load('usual-numbers')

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
