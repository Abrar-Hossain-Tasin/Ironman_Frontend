// The website's copy of the price rule gives the same totals as the backend. Same examples as in PriceRuleTest.java.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8')
const code = ts.transpileModule(read('../lib/price-rule.ts'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } })
const { billOf, couponDiscount, servicesTotal } = await import(`data:text/javascript,${encodeURIComponent(code.outputText)}`)

const examples = JSON.parse(read('./price-examples.json'))
test('there are examples', () => assert.ok(examples.length > 10))
for (const { name, lines, coupon, freePickup = false, sameDay = null, extraTrips = 0, credit = 0, services, delivery, extra = 0, discount = 0, credited = 0, total } of examples) {
  test(name, () => {
    const numbers = { deliveryCharge: freePickup ? 0 : 40, freeDeliveryFrom: 300, sameDay }
    const work = servicesTotal(lines.map(([quantity, unitPrice]) => ({ quantity, unitPrice })))
    const off = coupon ? couponDiscount(work, { discountType: coupon.type, discountValue: coupon.value, minOrderAmount: coupon.least, maxDiscountAmount: coupon.most }) : 0
    assert.deepEqual(billOf(work, numbers, extraTrips, off, credit), { services, delivery, extraTrips, sameDay: extra, discount, credit: credited, total })
  })
}
