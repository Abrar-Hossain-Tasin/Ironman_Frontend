// What a phone without internet shows and sends: nothing gets lost, and the list never jumps back.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const source = readFileSync(new URL('../lib/taps.ts', import.meta.url), 'utf8')
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } })
const { afterAnswer, afterTap, answerOf, bagsInHand, needsOtherBagNumber, putRight, withTaps } = await import(`data:text/javascript,${encodeURIComponent(code.outputText)}`)

const at = '2026-01-05T10:00:00.000Z'
const visit = (id, kind = 'pickup', state = 'planned') => ({
  stop: { id, kind, state, onTheWayAt: null, arrivedAt: null, finishedAt: null },
  orderId: `order-${id}`, orderNumber: `IRN-${id}`, bagNumber: null, pieces: 5, canBegin: true, total: 140, paid: 0, due: 140,
  lines: [{ itemId: 'shirt', quantity: 5, counted: null }]
})
const tap = (stopId, action, body = {}, more = {}) => ({ id: `${stopId}-${action}`, userId: 'jashim', stopId, action, body, doneAt: at, late: false, state: 'waiting', reason: null, isKept: false, label: '', ...more })
const day = (...stops) => ({ day: '2026-01-05', stops, bags: [], back: [] })
const states = (list) => list.stops.map((door) => door.stop.state)

test('a bag number counted without internet is taken for no second order', () => {
  const list = day(visit('a'), visit('b'))
  const shown = withTaps(list, [tap('a', 'on-my-way'), tap('a', 'arrived'), tap('a', 'count', { lines: [{ itemId: 'shirt', quantity: 5 }], more: [], total: 140, bagNumber: 'B30', bagCount: 1 })])
  assert.deepEqual(bagsInHand(shown, 'order-b'), ['B30'])
  // The order itself may keep its own number, when he counts once more
  assert.deepEqual(bagsInHand(shown, 'order-a'), [])
})

test('three stops without internet are finished on the phone, with bag and money', () => {
  const list = day(visit('a'), visit('b', 'delivery'), visit('c', 'delivery'))
  const taps = [
    tap('a', 'on-my-way'), tap('a', 'arrived'), tap('a', 'count', { lines: [{ itemId: 'shirt', quantity: 4 }], more: [{ quantity: 2 }], total: 160, bagNumber: '17', bagCount: 2 }),
    tap('b', 'on-my-way'), tap('b', 'arrived'), tap('b', 'handover', { cash: 100, bkash: 40 }),
    tap('c', 'on-my-way'), tap('c', 'arrived'), tap('c', 'nobody-home')
  ]
  const shown = withTaps(list, taps)
  assert.deepEqual(states(shown), ['done', 'done', 'nobody_home'])
  assert.deepEqual(shown.bags, [{ orderId: 'order-a', orderNumber: 'IRN-a', bagNumber: '17', bagCount: 2, pieces: 6 }])
  assert.deepEqual(shown.back, [{ orderId: 'order-c', orderNumber: 'IRN-c', pieces: 5 }])
  assert.equal(shown.stops[0].lines[0].counted, 4)
  assert.equal(shown.stops[0].total, 160)
  assert.equal(shown.stops[1].due, 0)
  assert.equal(shown.stops[1].stop.finishedAt, at)
  assert.deepEqual(states(list), ['planned', 'planned', 'planned']) // the list of the backend stays as it was
})

test('he is on the way to one customer only', () => {
  assert.deepEqual(states(withTaps(day(visit('a'), visit('b')), [tap('a', 'on-my-way'), tap('b', 'on-my-way')])), ['planned', 'on_the_way'])
})

test('what the backend knows already is not done twice', () => {
  const done = visit('a', 'pickup', 'done')
  assert.equal(afterTap(done, tap('a', 'arrived')), done)
  const list = { ...day(done), bags: [{ orderId: 'order-a', bagNumber: '17', bagCount: 1, pieces: 5 }] }
  assert.equal(withTaps(list, [tap('a', 'count', { bagNumber: '17', lines: [] })]), list)
})

test('a sent tap still counts until the new list is there, a refused one does not', () => {
  assert.deepEqual(states(withTaps(day(visit('a')), [tap('a', 'arrived', {}, { state: 'sent' })])), ['arrived'])
  assert.deepEqual(states(withTaps(day(visit('a')), [tap('a', 'arrived', {}, { state: 'refused' })])), ['planned'])
})

test('which answers mean: try again later', () => {
  for (const status of [null, 401, 426, 429, 500, 502, 503]) assert.equal(answerOf(status, '', false).kind, 'no-internet', String(status))
  for (const status of [400, 404, 409]) assert.deepEqual(answerOf(status, 'Why', status === 409), { kind: 'refused', reason: 'Why', isKept: status === 409 })
})

test('without internet everything that waits is late from then on', () => {
  const taps = [tap('a', 'arrived'), tap('b', 'arrived', {}, { state: 'refused' })]
  assert.deepEqual(afterAnswer(taps, taps[0], { kind: 'no-internet' }).map((one) => one.late), [true, false])
})

test('a count with a bag number that was taken goes out again with another one, and nothing is counted anew', () => {
  const late = { ...tap('a', 'count', { bagNumber: '17', total: 80, lines: [{ itemId: 'i', quantity: 2 }] }), late: true }
  const [refused] = afterAnswer([late], late, answerOf(409, 'Another order still has this bag number.', true, 'bag_number_in_use'))
  assert.ok(needsOtherBagNumber(refused))
  assert.ok(!needsOtherBagNumber(afterAnswer([late], late, answerOf(409, 'This visit was given to somebody else before.', true))[0]))
  const again = putRight(refused, 'new', { bagNumber: '18' })
  assert.deepEqual([again.id, again.state, again.late, again.isKept, again.doneAt], ['new', 'waiting', true, false, late.doneAt])
  assert.deepEqual(again.body, { ...late.body, bagNumber: '18' })
  assert.deepEqual(states(withTaps(day(visit('a')), [again])), ['done'])
})

test('a refused tap: at the door he sees why, a late one stays on the list', () => {
  const refused = { kind: 'refused', reason: 'The visit is over', isKept: true }
  const early = tap('a', 'count')
  assert.deepEqual(afterAnswer([early], early, refused), [])
  const late = { ...early, late: true }
  assert.deepEqual(afterAnswer([late], late, refused), [{ ...late, state: 'refused', reason: 'The visit is over', isKept: true }])
  // It became late while it was on its way, so the office does not have it yet: it goes out once more
  assert.deepEqual(afterAnswer([late], early, refused), [late])
  const here = tap('a', 'arrived', {}, { late: true })
  assert.deepEqual(afterAnswer([here], here, refused), []) // no clothes and no money, so nothing to talk about
})

test('a tap by mistake is taken back one step at a time', () => {
  const list = day(visit('a'), visit('b'))
  const [way, here, back] = [tap('a', 'on-my-way'), tap('a', 'arrived'), tap('a', 'one-step-back')]
  assert.deepEqual(states(withTaps(list, [way, back])), ['planned', 'planned'])
  assert.deepEqual(states(withTaps(list, [way, here, back])), ['on_the_way', 'planned'])
  assert.deepEqual(states(withTaps(list, [here, back])), ['planned', 'planned']) // he was never on the way
  const again = withTaps(list, [way, here, back, back]).stops[0].stop
  assert.deepEqual([again.state, again.onTheWayAt, again.arrivedAt], ['planned', null, null])
  assert.deepEqual(states(withTaps(list, [way, back, tap('b', 'on-my-way')])), ['planned', 'on_the_way'])
  const done = visit('a', 'pickup', 'done')
  assert.equal(afterTap(done, back), done) // what is finished stays finished
  const late = { ...back, late: true }
  assert.deepEqual(afterAnswer([late], late, { kind: 'refused', reason: 'The visit is over', isKept: true }), [])
})
