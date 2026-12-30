// What is written down about a piece and not sent: it survives a closed window and a new start, and nobody else sees it.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const compiled = (file) => ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/^import .*$/gm, '')
const load = (text) => import(`data:text/javascript,${encodeURIComponent(text)}`)
const { unsentList } = await load(compiled('../lib/unsent.ts'))
const { sumsIn } = await load(compiled('../lib/claims.ts'))

/** The database of the browser, which stays when the page is loaded again. */
function storage() {
  const kept = new Map()
  return { kept, all: async () => [...kept.values()], put: async (one) => void kept.set(one.pieceId, one), remove: async (id) => void kept.delete(id), clear: async () => kept.clear() }
}
const shirt = { userId: 'nasrin', pieceId: 'p1', name: 'Tag 104: Shirt', order: { orderNumber: 'IRN-1' } }
const see = { marks: ['old_stain'], care: null, note: 'Left sleeve' }

test('marks, words and a photo are still there after a new start', async () => {
  const store = storage()
  const list = unsentList(store)
  const photo = { file: new Blob(['x']), takenAt: '2026-12-29T10:00:00Z' }
  list.keep(shirt, { see })
  list.keep(shirt, { ask: 'Shall we try it?' })
  list.keep(shirt, { photo })
  await list.written()

  const again = unsentList(store)
  await again.load()
  const [one] = again.now()
  assert.deepEqual([one.see, one.ask, one.photo, one.userId, one.order.orderNumber], [see, 'Shall we try it?', photo, 'nasrin', 'IRN-1'])
})

test('what is sent goes, and the rest stays', async () => {
  const store = storage()
  const list = unsentList(store)
  list.keep(shirt, { see, ask: 'Shall we try it?' })
  list.keep(shirt, { see: undefined })
  assert.equal(list.now()[0].ask, 'Shall we try it?')
  list.keep(shirt, { ask: undefined })
  await list.written()
  assert.deepEqual([list.now(), store.kept.size], [[], 0])
})

test('an opened form without a word in it is nothing', async () => {
  const store = storage()
  const list = unsentList(store)
  list.keep(shirt, { see: { marks: [], care: null, note: '  ' } })
  await list.written()
  assert.deepEqual([list.now(), store.kept.size], [[], 0])
})

test('signing out forgets everything, also what is still being written', async () => {
  const store = storage()
  const list = unsentList(store)
  list.keep(shirt, { see })
  await list.forget()
  assert.deepEqual([list.now(), store.kept.size], [[], 0])
})

test('somebody else at the same phone does not get the words of the first one', async () => {
  const list = unsentList(storage())
  list.keep(shirt, { see })
  list.keep({ ...shirt, userId: 'alamgir' }, { ask: 'May we?' })
  assert.equal(list.now().find((one) => one.userId === 'alamgir').see, undefined)
})

test('after two weeks it is forgotten, and what was typed while it loads is newer', async () => {
  const store = storage()
  let now = Date.parse('2026-12-29T10:00:00Z')
  const list = unsentList(store, () => now)
  list.keep(shirt, { ask: 'Old' })
  list.keep({ ...shirt, pieceId: 'p2' }, { ask: 'Old too' })
  await list.written()
  now += 15 * 86_400_000
  const later = unsentList(store, () => now)
  const loading = later.load()
  later.keep(shirt, { ask: 'New' })
  await loading
  await later.written()
  assert.deepEqual(later.now().map((one) => one.ask), ['New'])
})

test('without a storage it stays as long as the page is open', async () => {
  const broken = async () => { throw new Error('no storage') }
  const list = unsentList({ all: broken, put: broken, remove: broken, clear: broken })
  await list.load()
  list.keep(shirt, { see })
  await list.written()
  assert.equal(list.now().length, 1)
})

test('the sums of money in an answer to a customer', () => {
  assert.deepEqual(sumsIn('We pay 100 taka for it, and BDT 1,500 later'), [100, 1500])
  assert.deepEqual(sumsIn('আমরা ১০০ টাকা দেব, ৳২৫০ নয়'), [100, 250])
  assert.deepEqual(sumsIn('Two shirts, order 2045, within 5 working days'), [])
})
