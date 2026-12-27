// The website on the Home Screen of an iPhone: its icon, who is told how to put it there, and files without a browser around the page.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { beforeEach } from 'node:test'
import ts from 'typescript'

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url))
const compiled = (file) => ts.transpileModule(read(file).toString(), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/^import .*$/gm, '')
const { fromHomeScreen, iphoneWindow, saveFile } = await import(`data:text/javascript,${encodeURIComponent(`const toast = globalThis.toast = {}
${compiled('lib/home-screen.ts')}
${compiled('lib/phone.ts')}`)}`)

/** Width, height, and whether something in the picture is clear. An iPhone would paint that black. */
function picture(file) {
  const bytes = read(file)
  assert.equal(bytes.toString('latin1', 1, 4), 'PNG', file)
  const hasClear = [4, 6].includes(bytes[25]) || bytes.includes('tRNS')
  return { size: `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`, hasClear }
}

test('the icon for an iPhone is a full square', () => assert.deepEqual(picture('app/apple-icon.png'), { size: '180x180', hasClear: false }))

test('every icon of the manifest is there, in the size that it names', () => {
  const { icons, short_name: name } = JSON.parse(read('public/manifest.webmanifest'))
  assert.deepEqual(icons.map((icon) => icon.sizes), ['192x192', '512x512'])
  for (const icon of icons) assert.deepEqual(picture(`public${icon.src}`), { size: icon.sizes, hasClear: false }, icon.src)
  assert.ok(read('app/layout.web.tsx').includes(`appleWebApp: { title: shop?.name ?? '${name}' }`), 'one name for all phones, until the owner writes another one')
})

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'
const windows = {
  [`${IPHONE} Version/26.0 Mobile/15E148 Safari/604.1`]: 'browser',
  [`${IPHONE} CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`]: 'browser',
  [`${IPHONE} Mobile/15E148 [FBAN/FBIOS;FBAV/540.0.0.0;FBDV/iPhone15,2]`]: 'other-app',
  [`${IPHONE} Mobile/15E148 Instagram 410.0.0.0`]: 'other-app',
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36': null,
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15': null
}
for (const [agent, where] of Object.entries(windows)) {
  test(`${where ?? 'no hint'}: ${agent.slice(12)}`, () => {
    assert.equal(iphoneWindow(agent, false), where)
    assert.equal(iphoneWindow(agent, true), null)
  })
}

// ── Files ──
const receipt = new Blob(['%PDF'], { type: 'application/pdf' })
let downloads, shared, waiting

/** A phone whose share menu answers with one of these after the other: nothing (it worked), or the name of a mistake. */
function phone({ answers = [], ...browser }) {
  const share = async ({ files }) => {
    shared.push(...files)
    const mistake = answers.shift()
    if (mistake) throw new DOMException('no', mistake)
  }
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { share, canShare: () => true, ...browser } })
}

beforeEach(() => {
  ;[downloads, shared, waiting] = [[], [], []]
  globalThis.window = { setTimeout() {} }
  globalThis.document = { createElement: () => ({ click() { downloads.push(this.download) } }) }
  globalThis.toast.ready = (text, button, onTap) => waiting.push(onTap)
})

test('from the Home Screen a file goes to the share menu, with its name and kind', async () => {
  phone({ standalone: true })
  assert.ok(fromHomeScreen())
  await saveFile(receipt, 'Receipt 1.pdf')
  assert.deepEqual([shared[0].name, shared[0].type, downloads], ['Receipt 1.pdf', 'application/pdf', []])
})

for (const [where, browser] of Object.entries({ 'Safari': { standalone: false }, 'another browser': {}, 'an old iPhone that cannot share files': { standalone: true, canShare: undefined } })) {
  test(`${where} downloads the file`, async () => {
    phone(browser)
    await saveFile(receipt, 'Receipt 1.pdf')
    assert.deepEqual([downloads, shared], [['Receipt 1.pdf'], []])
  })
}

test('closing the share menu is no mistake', async () => {
  phone({ standalone: true, answers: ['AbortError'] })
  await saveFile(receipt, 'Receipt 1.pdf')
  assert.deepEqual([waiting, downloads], [[], []])
})

test('a file that came too late for the tap waits for another one, and is not loaded again', async () => {
  phone({ standalone: true, answers: ['NotAllowedError'] })
  await saveFile(receipt, 'Receipt 1.pdf')
  assert.equal(waiting.length, 1)
  waiting[0]()
  assert.equal(shared.length, 2)
  assert.equal(shared[0], shared[1])
})

test('any other mistake is told', async () => {
  phone({ standalone: true, answers: ['DataError'] })
  await assert.rejects(saveFile(receipt, 'Receipt 1.pdf'), { name: 'DataError' })
})
