// What the washer and the ironer have to do with the clothes of an order, and what only lies with them.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const source = readFileSync(new URL('../lib/pieces.ts', import.meta.url), 'utf8')
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/^import .*$/gm, '')
const { toDo } = await import(`data:text/javascript,${encodeURIComponent(compiled)}`)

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
