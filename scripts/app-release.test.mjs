// When the app speaks of a new version, and when it stays quiet.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const load = (name) => {
  const source = readFileSync(new URL(`../lib/${name}.ts`, import.meta.url), 'utf8')
  return import(`data:text/javascript,${encodeURIComponent(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText)}`)
}
const { isNewer, isQuiet, versionIn } = await load('app-release')
const { isInsideAnotherApp } = await load('app-file')

test('versions are compared by numbers', () => {
  assert.ok(isNewer('0.10.0', '0.9.9'))
  assert.ok(isNewer('1.0.0', '0.99.99'))
  assert.ok(!isNewer('0.2.0', '0.2.0'))
  assert.ok(!isNewer('0.1.9', '0.2.0'), 'an older file on the website is no update')
})

test('only a version is a version', () => {
  assert.equal(versionIn({ version: '0.2.0', size: 1 }), '0.2.0')
  for (const answer of [null, 'text', {}, { version: 2 }, { version: '<b>1</b>' }, { version: '1.2' }]) assert.equal(versionIn(answer), null)
})

test('"Later" is for a day and for this version', () => {
  const now = Date.parse('2027-01-10T10:00:00Z'), hour = 3_600_000
  assert.ok(isQuiet(`0.3.0 ${now - 23 * hour}`, '0.3.0', now))
  assert.ok(!isQuiet(`0.3.0 ${now - 25 * hour}`, '0.3.0', now))
  assert.ok(!isQuiet(`0.3.0 ${now - hour}`, '0.4.0', now), 'the next version is told at once')
  assert.ok(!isQuiet(`0.3.0 ${now + hour}`, '0.3.0', now), 'the clock of the phone was wrong')
  assert.ok(!isQuiet(null, '0.3.0', now))
})

test('the windows of other apps load no app files', () => {
  const chrome = 'Mozilla/5.0 (Linux; Android 14; SM-A146B) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'
  assert.ok(!isInsideAnotherApp(chrome))
  assert.ok(isInsideAnotherApp(chrome + ' [FB_IAB/FB4A;FBAV/480.0;]'))
  assert.ok(isInsideAnotherApp(chrome.replace('SM-A146B)', 'SM-A146B; wv)')))
})
