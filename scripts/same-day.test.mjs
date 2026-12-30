// Which times the booking offers when the clothes shall come back on the same day. SameDayTest.java has the same rule in the backend.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const code = ts.transpileModule(readFileSync(new URL('../lib/same-day.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } })
const { hoursOf, returnsOn, pickupsFor, withoutOrder, isForSameDay, normalTotal } = await import(`data:text/javascript,${encodeURIComponent(code.outputText)}`)

const TODAY = '2026-12-27'
/** The times of the shop. left: so many visits still fit in each of them. */
const day = (name, change = {}, left = [20, 20, 20, 20, 20]) => ({
  day: name,
  open: true,
  note: null,
  piecesLeft: 400,
  sameDayLeft: 50,
  windows: [['10:00', '12:00'], ['14:00', '16:00'], ['16:00', '18:00'], ['18:00', '20:00'], ['20:00', '22:00']].map(([startsAt, endsAt], index) => ({ id: index + 1, startsAt, endsAt, left: left[index] })),
  ...change
})
const ids = (one) => one.windows.map((window) => window.id)

test('the slowest work of an order counts', () => {
  assert.equal(hoursOf([{ sameDayHours: 2 }, { sameDayHours: 4 }, { sameDayHours: 2 }]), 4)
})

test('one service that never comes back on the same day is enough for no', () => {
  assert.equal(hoursOf([{ sameDayHours: 2 }, { sameDayHours: null }]), null)
  assert.equal(hoursOf([]), null)
})

test('the hours count from the end of the pickup until the begin of the return', () => {
  assert.deepEqual(ids(returnsOn(day(TODAY), '12:00', 2)), [2, 3, 4, 5])
  assert.deepEqual(ids(returnsOn(day(TODAY), '12:00', 4)), [3, 4, 5])
  assert.deepEqual(ids(returnsOn(day(TODAY), '20:00', 1)), [])
})

test('only pickups with a return on the same day are offered', () => {
  assert.deepEqual(ids(pickupsFor([day('2026-12-28')], 5, 4, TODAY)[0]), [1, 2])
  assert.deepEqual(ids(pickupsFor([day('2026-12-28')], 5, 2, TODAY)[0]), [1, 2, 3])
})

test('a pickup counts for nothing if all later returns are full', () => {
  assert.deepEqual(ids(pickupsFor([day('2026-12-28', {}, [20, 20, 20, 0, 0])], 5, 2, TODAY)[0]), [1])
})

test('in the evening it is too late today, and the page says so', () => {
  const evening = day(TODAY, { windows: day(TODAY).windows.slice(3) })
  const [today, tomorrow] = pickupsFor([evening, day('2026-12-28')], 5, 2, TODAY)
  assert.equal(today.open, false)
  assert.equal(today.note, 'Too late today')
  assert.deepEqual(ids(tomorrow), [1, 2, 3])
})

test('a day with room for fewer pieces is full and not closed', () => {
  const [full] = pickupsFor([day('2026-12-28', { sameDayLeft: 4 })], 5, 2, TODAY)
  assert.equal(full.open, true)
  assert.deepEqual(full.windows, [])
})

test('a closed day keeps its own reason', () => {
  const [eid] = pickupsFor([day(TODAY, { open: false, note: 'Eid', windows: [] })], 5, 2, TODAY)
  assert.equal(eid.note, 'Eid')
  assert.equal(eid.open, false)
})

test('an order that is moved does not stand in its own way', () => {
  const full = [0, 0, 0, 0, 0]
  const [own, other] = withoutOrder(
    [day('2026-12-28', { sameDayLeft: 0, piecesLeft: 3 }, full), day('2026-12-29', { sameDayLeft: 0 }, full)],
    { pieces: 5, promisedDay: '2026-12-28' },
    [{ day: '2026-12-28', windowId: 1 }, { day: '2026-12-28', windowId: 3 }]
  )
  assert.equal(own.sameDayLeft, 5)
  assert.equal(own.piecesLeft, 8)
  assert.deepEqual(own.windows.map((window) => window.left), [1, 0, 1, 0, 0])
  assert.equal(other.sameDayLeft, 0)
  assert.deepEqual(other.windows.map((window) => window.left), full)
})

test('a promise that was kept or broken is not open any more', () => {
  assert.equal(isForSameDay({ sameDay: { charge: 50, hours: 2, result: null } }), true)
  assert.equal(isForSameDay({ sameDay: { charge: 0, hours: 2, result: 'off' } }), false)
  assert.equal(isForSameDay({ sameDay: null }), false)
  assert.equal(isForSameDay({}), false) // saved on a phone by an older version
})

test('without the promise the order costs less by its extra price, and a credit never pays more than the rest', () => {
  const order = (totalAmount, creditAmount, charge) => ({ totalAmount, creditAmount, sameDay: { charge, hours: 4, result: null } })
  assert.equal(normalTotal(order(300, 0, 50)), 250)
  assert.equal(normalTotal(order(200, 100, 50)), 150)
  assert.equal(normalTotal(order(20, 280, 50)), 0, 'the credit pays all of it')
  assert.equal(normalTotal({ totalAmount: 300, creditAmount: 0, sameDay: null }), 300)
})
