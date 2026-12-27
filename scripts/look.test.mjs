// The colours of the business card: words on them can be read, and the places that Tailwind does not reach have the same ones.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const { default: config } = await import(`data:text/javascript,${encodeURIComponent(ts.transpileModule(read('tailwind.config.ts'), { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText)}`)
const { page, surface, bad, alarm } = config.theme.extend.colors
/** The two colours of the card and their shades stand at the top of the styles, so that the owner can choose others. */
const ironman = Object.fromEntries(['navy', 'navy-dark', 'red', 'red-dark', 'tint', 'muted', 'edge'].map((name) => [name, '#' + new RegExp(`--${name}: (\\d+) (\\d+) (\\d+);`).exec(read('app/globals.css')).slice(1).map((part) => Number(part).toString(16).padStart(2, '0')).join('')]))

const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (one, other) => {
  const [more, less] = [light(one), light(other)].sort((a, b) => b - a)
  return (more + 0.05) / (less + 0.05)
}
const { muted, edge } = ironman

test('red and dark blue are the ones of the card', () => {
  assert.equal(ironman.navy, '#231d5d')
  assert.equal(ironman.red, '#e32734')
  const { ironman: brand, muted, edge } = config.theme.extend.colors
  assert.deepEqual([...Object.values(brand), muted, edge], Object.keys(ironman).map((name) => `rgb(var(--${name}) / <alpha-value>)`))
})

test('words can be read on every colour that lies behind them', () => {
  const pairs = { 'white on red': ['#ffffff', ironman.red], 'white on dark blue': ['#ffffff', ironman.navy], 'dark blue on the page': [ironman.navy, page], 'quiet words on the page': [muted, page], 'small red words on the page': [ironman['red-dark'], page], 'small red words on light red': [ironman['red-dark'], ironman.tint], 'a mistake': [bad.DEFAULT, bad.soft] }
  for (const [name, [words, behind]] of Object.entries(pairs)) assert.ok(contrast(words, behind) >= 4.5, `${name}: ${contrast(words, behind).toFixed(2)}`)
})

test('a red block on dark blue, a red icon and the edge of a field are seen', () => {
  const pairs = { 'red on dark blue': [ironman.red, ironman.navy], 'red on light red': [ironman.red, ironman.tint], 'edge on white': [edge, surface], 'edge on the page': [edge, page] }
  for (const [name, [one, other]] of Object.entries(pairs)) assert.ok(contrast(one, other) >= 3, `${name}: ${contrast(one, other).toFixed(2)}`)
})

test('something wrong keeps its red, whatever the shop chooses', () => {
  assert.equal(alarm.toLowerCase(), ironman.red)
  assert.ok(contrast(alarm, surface) >= 3)
  assert.ok(contrast(bad.DEFAULT ?? bad, surface) >= 4.5)
})

test('the phone, the map and the arrow of a list have the same colours', () => {
  const colours = read('android/app/src/main/res/values/colors.xml').toLowerCase()
  assert.ok(colours.includes(`<color name="brand">${ironman.red}</color>`))
  assert.ok(colours.includes(`<color name="navy">${ironman.navy}</color>`))
  for (const file of ['components/tracking/map-pin.ts', 'components/tracking/location-map.tsx']) assert.ok(read(file).includes('rgb(var(--red))'), file)
  assert.ok(read('app/globals.css').toLowerCase().includes(`stroke='${encodeURIComponent(ironman.navy)}'`.toLowerCase()))
})

test('the clock of the phone is white, because the app is dark blue behind it', () => {
  assert.equal(JSON.parse(read('capacitor.config.json')).plugins.SystemBars.style, 'DARK')
  assert.match(read('android/app/src/main/res/values/styles.xml'), /android:windowBackground">@color\/navy</)
})
