// What the first customers meet: what waits for them comes first, no page waits for ever, and visitors do not load the words of the office.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8')
const compiled = (file) => ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/^import .*$/gm, '')
const load = (text) => import(`data:text/javascript,${encodeURIComponent(text)}`)
const { answerText, byUrgency, canChangeClothes, isSameDoor, usualFinish } = await load(`${compiled('../lib/days.ts')}\n${compiled('../lib/orders.ts')}`)
const { ApiError, NoAnswerError, ask, hadNoAnswer, isNotThere } = await load(`const process = { env: {} }\n${compiled('../lib/api-base.ts')}`)

const visit = (day, state = 'planned') => ({ day, startsAt: '10:00', endsAt: '12:00', state })
const question = (dueAt, answer = null) => ({ question: { dueAt, answer } })
const order = (name, pickup, delivery, more = {}) => ({ name, status: 'sorted', restNeedsTime: false, pieceNotes: [], pickup, delivery, ...more })

test('an order that needs the customer comes first, then the next visit at the door', () => {
  const orders = [
    order('delivery on the 9th', visit('2026-01-03', 'done'), visit('2026-01-09')),
    order('pickup on the 6th', visit('2026-01-06'), visit('2026-01-08'), { status: 'booked' }),
    order('missed', visit('2026-01-04', 'failed'), visit('2026-01-20'), { restNeedsTime: true }),
    order('asked', visit('2026-01-03', 'done'), visit('2026-01-12'), { pieceNotes: [question('2026-01-06T12:00:00Z')] })
  ]
  const names = orders.sort(byUrgency).map((one) => one.name)
  assert.deepEqual(new Set(names.slice(0, 2)), new Set(['missed', 'asked']))
  assert.deepEqual(names.slice(2), ['pickup on the 6th', 'delivery on the 9th'])
})

test('a card says until when the first open question has to be answered', () => {
  const done = visit('2026-01-03', 'done')
  const asked = order('asked', done, visit('2026-01-12'), { pieceNotes: [question('2026-01-08T12:00:00Z'), question('2026-01-06T12:00:00Z'), question('2026-01-05T12:00:00Z', 'yes')] })
  assert.match(answerText(asked), /^We need your answer by .*6 Jan/)
  assert.equal(answerText({ ...asked, status: 'cancelled' }), null)
  assert.ok(!answerText({ ...asked, pieceNotes: [question('2026-01-05T12:00:00Z', 'yes')] }))
})

test('a suit and a jacket start on a hanger, a shirt and a saree folded', () => {
  for (const cloth of ['Suit', 'Jacket', 'Sherwani']) assert.equal(usualFinish(cloth), 'hanger', cloth)
  for (const cloth of ['Shirt', 'T-Shirt', 'Pants', 'Bed sheet', 'Saree', 'Silk saree']) assert.equal(usualFinish(cloth), 'fold', cloth)
})

test('two orders of one customer at one door need one ring, the same house number elsewhere does not', () => {
  const at = (more) => ({ place: { contactPhone: '+8801700000001', areaId: 'gulshan', addressLine1: 'House 3', addressLine2: null, ...more } })
  assert.ok(isSameDoor(at(), at()))
  for (const other of [{ areaId: 'banani' }, { addressLine1: 'House 4' }, { addressLine2: 'Flat 2' }, { contactPhone: '+8801700000002' }]) assert.ok(!isSameDoor(at(), at(other)), JSON.stringify(other))
  assert.ok(!isSameDoor({ place: null }, { place: null }))
})

test('the office can change the clothes from the booking until the work, and not in a finished or stopped order', () => {
  for (const status of ['booked', 'pickup_planned', 'picked_up', 'in_shop', 'sorted']) assert.ok(canChangeClothes({ status, stopped: null }), status)
  for (const status of ['ready', 'delivery_planned', 'out_for_delivery', 'delivered', 'closed', 'cancelled']) assert.ok(!canChangeClothes({ status, stopped: null }), status)
  assert.ok(!canChangeClothes({ status: 'sorted', stopped: {} }))
})

test('what the shop sends to a customer with one tap has its Bangla where the customer can read it', () => {
  const source = read('../components/shop/piece-dialog.tsx')
  const ready = [...source.matchAll(/^const (?:QUESTIONS|REASONS) = \[(.*)\]$/gm)].flatMap(([, list]) => [...list.matchAll(/'([^']+)'/g)].map(([, text]) => text))
  assert.equal(ready.length, 6)
  const pages = JSON.parse(read('../messages/pages.bn.json'))
  for (const text of ready) assert.ok(pages[text], text)
})

/** A server that takes the call and never answers. */
const silent = (_, { signal }) => new Promise((_, fail) => signal.addEventListener('abort', () => fail(signal.reason)))

test('a server that never answers is given up after 20 seconds, a photo after two minutes', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  t.mock.method(globalThis, 'fetch', silent)
  for (const [isFile, seconds] of [[false, 20], [true, 120]]) {
    let said = null
    const wait = ask('/orders', {}, isFile).catch((error) => (said = error))
    t.mock.timers.tick(seconds * 1000 - 1)
    await new Promise(setImmediate)
    assert.equal(said, null)
    t.mock.timers.tick(1)
    await wait
    assert.ok(said instanceof NoAnswerError)
    assert.ok(hadNoAnswer(said))
  }
})

test('what is not there is something else than no answer', () => {
  assert.ok(isNotThere(new ApiError('Order not found', 404)))
  assert.ok(!isNotThere(new ApiError('Broken', 500)))
  assert.ok(!isNotThere(new NoAnswerError()))
})

const [forAll, forOffice] = ['pages', 'office'].map((name) => JSON.parse(read(`../messages/${name}.bn.json`)))

test('a visitor has no words of the office, and the office gets them later', async () => {
  const { say, learnSentences } = await load(`const bangla = ${JSON.stringify(forAll)}\n${compiled('../lib/words/words.ts')}`)
  assert.equal(say('Book a pickup', 'bn'), forAll['Book a pickup'])
  const [english, bangla] = Object.entries(forOffice).find(([text]) => /^[A-Z][a-z]+ [a-z]+ [a-z]+ [a-z]+$/.test(text))
  assert.notEqual(say(english, 'bn'), bangla)
  learnSentences(forOffice)
  assert.equal(say(english, 'bn'), bangla)
  assert.deepEqual(Object.keys(forAll).filter((text) => text in forOffice), [])
})

test('digits are 0 to 9 in Bangla too', () => {
  const files = { pages: forAll, office: forOffice }
  const backend = new URL('../../Ironman_Backend/src/main/resources/texts/messages.bn.json', import.meta.url)
  if (existsSync(backend)) files.backend = JSON.parse(readFileSync(backend, 'utf8'))
  for (const [name, texts] of Object.entries(files)) assert.deepEqual(Object.values(texts).filter((text) => /[\u09e6-\u09ef]/.test(text)), [], name)
})

test('the customer reads every note of the tracking in Bangla', () => {
  const services = new URL('../../Ironman_Backend/src/main/java/com/ironman/service/', import.meta.url)
  if (!existsSync(services)) return
  const source = readdirSync(services).map((name) => readFileSync(new URL(name, services), 'utf8')).join('\n')
  const notes = [...source.matchAll(/orderSteps\.to\(.*, "([^"]+)"( \+ .*)?\);/g)].map(([, text, more]) => (more ? `${text}{0}` : text))
  assert.ok(notes.length >= 4)
  assert.deepEqual(notes.filter((text) => !(text in forAll)), [])
})
