// What the office writes itself: colours that can be read, policies whose numbers come from the settings, places in a text that nobody loses.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const load = (code) => import(`data:text/javascript,${encodeURIComponent(ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText)}`)

const colors = await load(read('lib/colors.ts'))
const policies = JSON.parse(read('messages/policies.json'))
const { sectionsOf, policyPlaces } = await load(read('lib/policies.ts').replace(/^import texts .*$/m, 'const texts = {}').replace(/^import type .*$/m, 'type Place = { kept: string; name: string }'))
const bangla = { 'order number': 'অর্ডার নম্বর', amount: 'টাকা' }
const places = await load(read('lib/places.ts').replace(/^import .*$/m, `const say = (text, language) => language === 'bn' ? (${JSON.stringify(bangla)})[text] ?? text : text`))
const { siteTexts, siteParts } = await load(read('lib/site-texts.ts'))

test('every pair of colours that the page offers can be read, also in its lighter and darker shades', () => {
  const pairs = [...read('components/admin/shop-identity.tsx').matchAll(/main: '(#\w{6})', accent: '(#\w{6})'/g)].map(([, main, accent]) => [main, accent])
  assert.equal(pairs.length, 4)
  for (const [main, accent] of pairs) assert.ok(colors.contrast(main, accent) >= colors.SEEN, `${main} ${accent}: ${colors.contrast(main, accent).toFixed(2)}`)
  for (const [main, accent] of [Object.values(colors.standardColors), ...pairs, ['#767676', '#767676'], ['#0000ff', '#d00000']]) {
    const shades = colors.shadesOf(main, accent)
    for (const [name, words, behind] of [['quiet words', shades.muted, '#f5f5fa'], ['white on main', '#ffffff', shades.navy], ['white on accent', '#ffffff', shades.red], ['small words', shades['red-dark'], '#f5f5fa'], ['small words on the tint', shades['red-dark'], shades.tint]])
      assert.ok(colors.contrast(words, behind) >= colors.READABLE - 0.01, `${main} ${accent} ${name}: ${colors.contrast(words, behind).toFixed(2)}`)
  }
})

test('without own colours the page keeps the ones of the card', () => {
  assert.deepEqual(colors.colorVariables(null), {})
  assert.deepEqual(colors.colorVariables({ mainColor: null, accentColor: null }), {})
  assert.deepEqual(Object.keys(colors.colorVariables({ mainColor: '#0f3d2e', accentColor: null })), ['--muted', '--edge', '--navy', '--navy-dark'])
  assert.equal(colors.colorVariables({ mainColor: '#0f3d2e', accentColor: null })['--navy'], '15 61 46')
})

test('both languages of a policy have the same sections and the same rules from the settings', () => {
  const known = new Set(policyPlaces.map((place) => place.kept))
  for (const [name, { en, bn }] of Object.entries(policies)) {
    const [english, says] = [sectionsOf(en), sectionsOf(bn)]
    assert.deepEqual(says.map((one) => one.paragraphs.length), english.map((one) => one.paragraphs.length), name)
    const used = (text) => [...text.matchAll(/\{([^}]*)\}/g)].map(([, place]) => place).sort()
    assert.deepEqual(used(bn), used(en), name)
    for (const place of used(en)) assert.ok(known.has(place), `${name}: ${place}`)
    assert.ok(english.every((one) => one.title && one.paragraphs.length), name)
  }
})

test('no policy has a number of the settings written into it', () => {
  for (const [name, { en, bn }] of Object.entries(policies)) for (const text of [en, bn]) assert.doesNotMatch(text.replace(/^## .*$/gm, ''), /\d/, name)
})

test('a place is shown by its name and kept by its number', () => {
  const line = [{ kept: '0', name: 'order number' }, { kept: '1', name: 'amount' }]
  assert.equal(places.forTheEditor('{0}: {1}', line, 'bn'), '{অর্ডার নম্বর}: {টাকা}')
  assert.equal(places.toKeep('{টাকা} for {অর্ডার নম্বর}', line, 'bn'), '{1} for {0}')
  assert.equal(places.brokenPlaces(places.toKeep('{order numbe} {amount}', line, 'en'), line), true)
  assert.equal(places.brokenPlaces('{1} for {0}', line), false)
  assert.deepEqual(places.missingPlaces('Only {1}', line).map((place) => place.name), ['order number'])
})

test('every text of the website can be edited, and every switch belongs to a part of a page', () => {
  const shown = siteParts.flatMap(({ parts }) => parts)
  assert.deepEqual(shown.flatMap((part) => part.keys).sort(), Object.keys(siteTexts).sort())
  // The backend takes only such keys
  for (const key of [...Object.keys(siteTexts), ...shown.map((part) => part.hide).filter(Boolean)]) assert.match(`site.${key}`, /^site\.[a-zA-Z0-9.]{1,60}$/)
})

test('the occasions and the places of the messages have Bangla for the office', () => {
  const file = new URL('../../Ironman_Backend/src/main/resources/texts/customer-messages.json', import.meta.url)
  if (!existsSync(file)) return
  const known = new Set(['pages', 'office'].flatMap((name) => Object.keys(JSON.parse(read(`messages/${name}.bn.json`)))).map((text) => text.toLowerCase()))
  for (const { name, lines } of JSON.parse(readFileSync(file, 'utf8')))
    for (const words of [name, ...lines.flatMap((line) => line.places ?? [])]) assert.ok(known.has(words.toLowerCase()), words)
})

test('a date of a policy is written the same on the server and in every browser', async () => {
  const { fullDay } = await load(read('lib/days.ts'))
  assert.equal(fullDay('2027-01-01', 'bn'), '1 জানুয়ারি, 2027')
  assert.equal(fullDay('2026-12-27', 'bn'), '27 ডিসেম্বর, 2026')
  assert.equal(fullDay('2027-01-01', 'en'), '1 January 2027')
})
