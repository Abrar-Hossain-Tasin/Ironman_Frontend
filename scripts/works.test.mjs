// Several roles for one person: the menu, the way of a message, the words for each work, and the warnings.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8')
const compiled = (file) => ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/^import .*$/gm, '')
const load = (text) => import(`data:text/javascript,${encodeURIComponent(text)}`)
const pages = (isApp) => load(`const isApp = ${isApp}\n${compiled('../lib/menu.ts')}\n${compiled('../lib/message-page.ts')}`)
const [website, app] = [await pages(false), await pages(true)]
const { areaNames, workWords, risksOf, withWhatItBrings, broughtBy, isOfficeWork, workOfNobody, rolesOf } = await load(compiled('../lib/works.ts'))

// What the backend knows: the rights of every role as it comes, and the list of the work that can be ticked
const java = (file) => read(`../../Ironman_Backend/src/main/java/com/ironman/config/${file}.java`)
const standard = {}
for (const [, right, roles] of java('Right').matchAll(/^ {2}([A-Z_]+)\(([a-z_, ]+)\)[,;]/gm)) for (const role of roles.split(', ')) (standard[role] ??= []).push(right)
const work = []
for (const [, area, right, brings] of java('WorkList').matchAll(/add\(Area\.([a-z]+), ([A-Z_]+)((?:, [A-Z_]+)*)\);/g)) {
  const direct = brings.split(', ').filter(Boolean)
  const all = new Set(direct.flatMap((one) => [one, ...(work.find((known) => known.right === one)?.all ?? [])]))
  work.push({ right, area, onlyByOwner: area !== 'delivery' && area !== 'shop', all: [...all], brings: [] })
}
for (const one of work) one.brings = one.all.filter((right) => work.some((known) => known.right === right))
const tickable = (rights) => rights.filter((right) => work.some((one) => one.right === right))

/** Somebody with these ticks, the way the backend answers. */
const person = (...ticked) => {
  const own = withWhatItBrings(ticked, work)
  return { role: 'staff', work: own, rights: ['OWN_ACCOUNT', 'OWN_PAY', ...new Set(own.flatMap((right) => [right, ...work.find((one) => one.right === right).all]))] }
}
const withRole = (...roles) => ({ ...person(...roles.flatMap((role) => tickable(standard[role]))), role: roles[0] })
const owner = (...roles) => ({ role: 'owner', rights: standard.owner, work: roles.length ? withRole(...roles).work : [] })
const labels = (user, where = website) => where.menuOf(user).map((item) => item.label)

test('every work has words, and every part a name', () => {
  assert.ok(work.length > 30)
  for (const { right, area } of work) {
    assert.ok(workWords[right]?.name && workWords[right].says, right)
    assert.ok(areaNames[area], area)
  }
  assert.deepEqual(Object.keys(workWords).filter((right) => !work.some((one) => one.right === right)), [])
})

test('who has one role keeps the short menu', () => {
  assert.deepEqual(labels(withRole('delivery_man')), ['Dashboard', 'My cash', 'My account'])
  for (const role of ['shift_lead', 'stain_expert', 'ironer', 'packer', 'washer']) assert.deepEqual(labels(withRole(role)), ['Dashboard', 'My account'], role)
  assert.equal(website.homeOf(withRole('operations_admin')), '/admin/dashboard')
  assert.ok(!labels(withRole('operations_admin')).includes('Shop'))
  assert.ok(labels(withRole('accounts_admin')).includes('Cash'))
  // The app has the pages of the office too, so nobody is sent to the browser
  for (const user of [withRole('operations_admin'), withRole('accounts_admin'), owner()]) assert.deepEqual(app.menuOf(user), website.menuOf(user))
})

test('several roles bring their pages together, each with a name that says which one', () => {
  assert.deepEqual(labels(withRole('delivery_man', 'ironer')), ['My visits', 'My cash', 'Shop', 'My account'])
  assert.deepEqual(labels(withRole('delivery_man', 'shift_lead', 'packer'), app), ['My visits', 'My cash', 'Shop', 'My account'])
  const both = labels(withRole('operations_admin', 'delivery_man', 'shift_lead'))
  for (const label of ['Dashboard', 'My visits', 'My cash', 'Shop', 'Plan visits', 'My account']) assert.equal(both.filter((one) => one === label).length, 1, label)
  assert.equal(both[0], 'Dashboard')
})

test('single work beside a role gets its page, and the own work comes first', () => {
  assert.deepEqual(labels(person('DELIVER', 'CASH')), ['My visits', 'My cash', 'Cash', 'My account'])
  assert.deepEqual(labels(person('IRON', 'NEWS')), ['Shop', 'Landing page', 'Broadcasts', 'My account'])
  assert.deepEqual(labels(person('SEE_PLACES')), ['All pieces', 'My account'])
  assert.deepEqual(labels(person('SEE_IRONING')), ['Ironing', 'My account'])
  // Every single work leads to a page, or stands on a page that comes along with it
  for (const { right } of work) assert.ok(labels(person(right)).length > 1, right)
})

test('an owner does everything in the shop, and gets visits only with the role for it', () => {
  assert.ok(labels(owner()).includes('Shop'))
  assert.ok(!labels(owner()).includes('My visits'))
  assert.ok(labels(owner('delivery_man')).includes('My visits'))
  assert.equal(website.homeOf(owner('delivery_man')), '/admin/dashboard')
  assert.equal(website.does(owner(), 'IRON'), false)
  assert.equal(website.does(owner('ironer'), 'IRON'), true)
})

test('a message leads to the list of the work that it is about', () => {
  const order = '5b7c'
  const helper = withRole('delivery_man', 'ironer')
  assert.equal(website.messagePage({ kind: 'visits', order }, helper), '/delivery/dashboard?order=5b7c')
  assert.equal(website.messagePage({ kind: 'cash', order: null }, helper), '/delivery/cash')
  assert.equal(website.messagePage({ kind: 'ironing', order }, helper), '/worker/dashboard?order=5b7c')
  assert.equal(website.messagePage({ kind: 'stopped', order }, helper), '/worker/dashboard?order=5b7c')
  assert.equal(website.messagePage({ kind: 'booked', order }, helper), null)
  const office = withRole('operations_admin', 'delivery_man')
  assert.equal(website.messagePage({ kind: 'visits', order }, office), '/delivery/dashboard?order=5b7c')
  assert.equal(website.messagePage({ kind: 'visits', order: null }, office), '/admin/assignments')
  assert.equal(website.messagePage({ kind: 'cancelled', order }, office), '/admin/orders/5b7c')
  assert.equal(website.messagePage({ kind: 'cash', order: null }, person('DELIVER', 'CASH')), '/admin/cash')
  assert.equal(app.messagePage({ kind: 'cash', order: null }, person('DELIVER', 'CASH')), '/admin/cash')
  assert.equal(website.messagePage({ kind: 'to_check', order }, person('CHECK_PAYMENTS')), '/admin/payments?order=5b7c')
})

test('no role warns as it comes, and the risky pairs do', () => {
  for (const role of Object.keys(standard).filter((one) => one !== 'owner' && one !== 'customer')) assert.deepEqual(risksOf(tickable(standard[role])), [], role)
  assert.equal(risksOf(['DELIVER', 'CASH']).length, 1)
  assert.equal(risksOf(['DELIVER', 'IRON']).length, 0)
  assert.equal(risksOf(['IRON', 'PACK', 'IRONING_RATES']).length, 2)
})

test('what comes along is ticked too, and says why', () => {
  assert.deepEqual(withWhatItBrings(['PROBLEMS'], work), ['SEE_ALL_ORDERS', 'PROBLEMS'])
  assert.deepEqual(broughtBy('SEE_ALL_ORDERS', ['PROBLEMS'], work), ['PROBLEMS'])
  assert.ok(withWhatItBrings(['BOOK_FOR_CALLER'], work).includes('CUSTOMERS'))
  assert.equal(isOfficeWork(['DELIVER', 'IRON'], work), false)
  assert.equal(isOfficeWork(['DELIVER', 'CASH'], work), true)
})

test('the owner sees which work waits for nobody', () => {
  const active = (user) => ({ ...user, active: true })
  assert.deepEqual(workOfNobody([active(owner())]), ['DELIVER', 'LEAD_SHOP', 'WASH', 'IRON', 'PACK'])
  assert.deepEqual(workOfNobody([active(owner('shift_lead')), active(withRole('delivery_man', 'ironer'))]), [])
  assert.deepEqual(workOfNobody([active(withRole('delivery_man')), active(withRole('shift_lead')), { ...withRole('ironer'), active: false }]), ['IRON'])
})

test('a sign-in from before the roles still has a name for the role', () => {
  assert.deepEqual(rolesOf({ role: 'ironer' }), [{ key: 'ironer', name: null }])
  assert.deepEqual(rolesOf({ role: 'staff', roles: [{ key: 'x', name: 'Iron man' }] }), [{ key: 'x', name: 'Iron man' }])
})

test('the history says roles and work as people say them', async () => {
  const compiledHistory = ['../lib/days.ts', '../lib/orders.ts', '../lib/utils.ts', '../lib/works.ts', '../lib/history-words.ts', '../lib/history.ts'].map((file) => compiled(file)).join('\n')
  const { rolesText, worksText, aboutText, valueText, whatText } = await load(`const [clsx, extendTailwindMerge] = [String, () => String]\n${compiledHistory}`)
  assert.equal(rolesText('shift_lead, Iron man'), 'Shift Lead, Iron man')
  assert.equal(worksText('DELIVER, IRON'), 'Pick up and deliver, Iron')
  assert.equal(aboutText({ subject: 'role', about: 'delivery_man' }), 'Delivery Man')
  assert.equal(whatText({ subject: 'role', what: 'created' }), 'Role made')
  assert.equal(valueText({ subject: 'role', what: 'work' }, 'PACK'), 'Final check and packing')
  assert.equal(valueText({ subject: 'account', what: 'role' }, 'owner, ironer'), 'Owner, Ironer')
  assert.equal(valueText({ subject: 'account', what: 'role' }, null), null)
})
