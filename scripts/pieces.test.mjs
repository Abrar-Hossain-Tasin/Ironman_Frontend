// What the washer and the ironer have to do with the clothes of an order, and what only lies with them.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const source = readFileSync(new URL('../lib/pieces.ts', import.meta.url), 'utf8')
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/^import .*$/gm, '')
const { inTheirPlace, inTheOrderOfTheWork, notSentIn, toDo } = await import(`data:text/javascript,${encodeURIComponent(compiled)}`)

const piece = (tag, more = {}) => ({ tag, mark: null, later: false, care: null, ...more })
const line = (cleaned, ironed, ...pieces) => ({ cleaned, ironed, pieces })
const tags = (of, work) => toDo(of, work).map((one) => one.tag)

test('a shirt that is only ironed is not for the washer, and a towel that is only washed not for the ironer', () => {
  assert.deepEqual(tags(line(false, true, piece(1)), 'cleaning'), [])
  assert.deepEqual(tags(line(false, true, piece(1)), 'ironing'), [1])
  assert.deepEqual(tags(line(true, false, piece(1), piece(2)), 'cleaning'), [1, 2])
  assert.deepEqual(tags(line(true, false, piece(1), piece(2)), 'ironing'), [])
})

test('what goes back without work, may not be ironed, is missing or goes its own way does not count', () => {
  const both = line(true, true, piece(1), piece(2, { mark: 'refused' }), piece(3, { care: 'no_iron' }), piece(4, { mark: 'missing' }), piece(5, { mark: 'waiting' }), piece(6, { later: true }), piece(7, { care: 'low_heat' }))
  assert.deepEqual(tags(both, 'cleaning'), [1, 3, 7])
  assert.deepEqual(tags(both, 'ironing'), [1, 7])
})

const order = (orderId, ...arrived) => ({ orderId, parts: [{ step: 'final_check', lines: [{ clothing: 'Shirt', cleaned: false, ironed: true, pieces: arrived.map((has, index) => piece(index + 1, { id: `${orderId}${index}`, arrived: has })) }] }] })
const names = (orders) => orders.map((one) => one.orderId)

test('a new order never pushes the card down that the packer is working on', () => {
  const before = [order('a', false), order('b', true, false), order('c', false)]
  assert.deepEqual(names(inTheirPlace(before, [order('new'), order('a', false), order('b', true, false), order('c', false)])), ['a', 'b', 'new', 'c'])
  assert.deepEqual(names(inTheirPlace(before, [order('new'), order('b', true, true), order('c', false)])), ['b', 'new', 'c'], 'one that is packed is gone')
  assert.deepEqual(names(inTheirPlace([order('a', false)], [order('new'), order('a', false)])), ['new', 'a'], 'nothing was begun, so the order of the shop counts')
  assert.deepEqual(names(inTheirPlace([], [order('a'), order('b')])), ['a', 'b'])
})

test('before "Washed" the washer hears which piece has something that nobody has got yet', () => {
  const [part] = order('a', false, false).parts
  assert.equal(notSentIn(part, ['a1']).length, 1)
  assert.match(notSentIn(part, ['a1'])[0], /Shirt/)
  assert.deepEqual(notSentIn(part, ['b0']), [])
})

test('the places of an order stand in the order of the work, and what is missing comes last', () => {
  const places = ['missing', 'packed', 'ironing', 'sorted'].map((place) => ({ place }))
  assert.deepEqual(inTheOrderOfTheWork(places).map((one) => one.place), ['sorted', 'ironing', 'packed', 'missing'])
})
