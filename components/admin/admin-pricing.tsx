'use client'

import { FormEvent, useEffect, useState } from 'react'
import { Dialog, Field, inputStyle, ReasonField } from '@/components/ui/form'
import { AmountInput, amountProblem } from '@/components/ui/amount-input'
import { LoadError } from '@/components/ui/load-error'
import { PricingTable } from '@/components/ui/pricing-table'
import { Sure } from '@/components/ui/sure'
import { apiFetch, endpoints } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { dateAndTime, formatBdt } from '@/lib/utils'
import type { ClothingType, PriceHistoryResponse, PricingCell, ServiceCategory } from '@/types'

/** One field of the price list. Without a price the service is not offered for this cloth type. */
type Choice = { clothingTypeId: string; serviceCategoryId: string }

/** The newest ones. The others come with one tap. */
const FIRST = 8

const REASONS = ['New price list', 'Costs have increased', 'Entered by mistake']

export function AdminPricing() {
  const [categories, setCategories] = useState<ServiceCategory[]>([])
  const [clothingTypes, setClothingTypes] = useState<ClothingType[]>([])
  const [pricing, setPricing] = useState<PricingCell[]>([])
  const [history, setHistory] = useState<PriceHistoryResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showsAll, setShowsAll] = useState(false)
  const [choice, setChoice] = useState<Choice | null>(null)
  const [price, setPrice] = useState('')
  const [reason, setReason] = useState('')
  const [offered, setOffered] = useState(true)
  const { busy, run } = useAction()

  async function load() {
    const [nextCategories, nextClothingTypes, nextPricing, nextHistory] = await Promise.all([
      apiFetch<ServiceCategory[]>(endpoints.categories),
      apiFetch<ClothingType[]>(endpoints.clothingTypes),
      apiFetch<PricingCell[]>(endpoints.pricing),
      apiFetch<PriceHistoryResponse[]>(endpoints.adminPricingHistory)
    ])
    setCategories(nextCategories)
    setClothingTypes(nextClothingTypes)
    setPricing(nextPricing)
    setHistory(nextHistory)
  }

  const show = () =>
    load().then(
      () => setError(null),
      (err) => setError(err instanceof Error ? err.message : 'The prices could not be loaded.')
    )
  useEffect(() => {
    void show()
    // Only once, when the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const today = choice
    ? pricing.find((cell) => cell.clothingTypeId === choice.clothingTypeId && cell.serviceCategoryId === choice.serviceCategoryId)
    : undefined

  // A digit too much would be the price of every order from this moment on
  const typed = amountProblem(price, { min: 1, whole: true }) ? 0 : Number(price)
  const highest = Math.max(0, ...pricing.map((cell) => cell.price))
  const isOdd = typed > 0 && (today ? typed >= today.price * 2 || typed <= today.price / 2 : highest > 0 && typed >= highest * 2)

  function open(next: Choice) {
    setChoice(next)
    setPrice('')
    setReason('')
    setOffered(true)
  }

  function save(event: FormEvent) {
    event.preventDefault()
    if (!choice) return
    void run(async () => {
      if (offered) {
        await apiFetch(endpoints.adminPricing, { method: 'POST', body: { ...choice, price: Number(price), reason } })
      } else if (today) {
        await apiFetch(endpoints.adminEndPrice(today.id), { method: 'PUT', body: { reason } })
      }
      setChoice(null)
      await load()
    }, 'Saved. This applies from now on')
  }

  const name = choice
    ? [clothingTypes.find((row) => row.id === choice.clothingTypeId)?.name, categories.find((row) => row.id === choice.serviceCategoryId)?.name].join(', ')
    : ''

  if (error) return <LoadError text={error} onRetry={show} />
  return (
    <div className="space-y-6">
      <section>
        <p className="mb-3 text-sm text-muted">
          Tap a price to change it. New prices apply from now on; existing orders keep their price. An empty field means the service is not offered.
        </p>
        <PricingTable
          categories={categories}
          clothingTypes={clothingTypes}
          pricing={pricing}
          onChoose={(clothingTypeId, serviceCategoryId) => open({ clothingTypeId, serviceCategoryId })}
        />
      </section>

      <section>
        <h2 className="heading">Every change</h2>
        <ul className="card lines mt-3">
          {history?.slice(0, showsAll ? undefined : FIRST).map((row) => (
            <li key={row.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <span className="font-bold text-ironman-navy">
                {row.clothingTypeName}, {row.serviceCategoryName}: {formatBdt(row.price)}
              </span>
              <span className="text-muted">
                {dateAndTime(row.effectiveFrom)} {row.effectiveTo ? `to ${dateAndTime(row.effectiveTo)}` : 'until today'}
              </span>
              <span className="basis-full text-muted">
                “{row.reason}”{row.setBy ? `, ${row.setBy}` : ''}
              </span>
            </li>
          ))}
        </ul>
        {!showsAll && history && history.length > FIRST ? (
          <button type="button" onClick={() => setShowsAll(true)} className="btn-plain mt-4">
            Show all
          </button>
        ) : null}
        {history?.length === 0 ? <p className="mt-3 text-sm text-muted">No prices yet.</p> : null}
      </section>

      {choice ? (
        <Dialog title={name} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={() => setChoice(null)}>
          <p className="text-sm text-muted">{today ? `Today: ${formatBdt(today.price)}` : 'Not offered today.'}</p>
          {offered ? (
            <Field label="New price in taka">
              <AmountInput className={inputStyle} min={1} whole value={price} onChange={(event) => setPrice(event.target.value)} autoFocus />
            </Field>
          ) : null}
          {offered && isOdd ? (
            <Sure key={price}>
              Yes, {formatBdt(typed)} is right. {today ? `Today it costs ${formatBdt(today.price)}.` : `The highest price today is ${formatBdt(highest)}.`}
            </Sure>
          ) : null}
          {today ? (
            <label className="tap-target flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!offered} onChange={(e) => setOffered(!e.target.checked)} />
              Stop offering this service
            </label>
          ) : null}
          <ReasonField value={reason} onChange={setReason} often={REASONS} />
        </Dialog>
      ) : null}
    </div>
  )
}
