'use client'

import { FormEvent, useEffect, useMemo, useState } from 'react'
import { toast } from '@/lib/toast'
import { Dialog, Field, inputStyle, ReasonField } from '@/components/ui/form'
import { PricingTable } from '@/components/ui/pricing-table'
import { apiFetch, endpoints } from '@/lib/api'
import { decorateCategories, decorateClothingTypes } from '@/lib/catalog'
import { useAction } from '@/lib/use-action'
import { dateAndTime, formatBdt } from '@/lib/utils'
import type { ClothingType, PriceHistoryResponse, PricingCell, ServiceCategory } from '@/types'

/** One field of the price list. Without a price the service is not offered for this cloth type. */
type Choice = { clothingTypeId: string; serviceCategoryId: string }

const REASONS = ['New price list', 'Costs went up', 'Typed by mistake']

export function AdminPricing() {
  const [categories, setCategories] = useState<ServiceCategory[]>([])
  const [clothingTypes, setClothingTypes] = useState<ClothingType[]>([])
  const [pricing, setPricing] = useState<PricingCell[]>([])
  const [history, setHistory] = useState<PriceHistoryResponse[] | null>(null)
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

  useEffect(() => {
    load().catch((err) => toast.error(err instanceof Error ? err.message : 'Could not load the prices'))
  }, [])

  const decoratedCategories = useMemo(() => decorateCategories(categories, pricing), [categories, pricing])
  const decoratedClothingTypes = useMemo(() => decorateClothingTypes(clothingTypes), [clothingTypes])

  const today = choice
    ? pricing.find((cell) => cell.clothingTypeId === choice.clothingTypeId && cell.serviceCategoryId === choice.serviceCategoryId)
    : undefined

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
    }, 'Saved. It counts from now on')
  }

  const name = choice
    ? [clothingTypes.find((row) => row.id === choice.clothingTypeId)?.name, categories.find((row) => row.id === choice.serviceCategoryId)?.name].join(', ')
    : ''

  return (
    <div className="space-y-6">
      <section>
        <p className="mb-3 text-sm text-gray-600">
          Tap a price to change it. A new price counts from now on, orders that are booked keep theirs. An empty field means: not offered.
        </p>
        <PricingTable
          categories={decoratedCategories}
          clothingTypes={decoratedClothingTypes}
          pricing={pricing}
          onChoose={(clothingTypeId, serviceCategoryId) => open({ clothingTypeId, serviceCategoryId })}
        />
      </section>

      <section>
        <h2 className="text-lg font-bold text-ironman-navy">Every change</h2>
        <ul className="mt-3 divide-y divide-ironman-navy-100 rounded-lg border border-ironman-navy-100 bg-white">
          {history?.map((row) => (
            <li key={row.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <span className="font-semibold text-ironman-navy">
                {row.clothingTypeName}, {row.serviceCategoryName}: {formatBdt(row.price)}
              </span>
              <span className="text-gray-600">
                {dateAndTime(row.effectiveFrom)} {row.effectiveTo ? `to ${dateAndTime(row.effectiveTo)}` : 'until today'}
              </span>
              <span className="basis-full text-gray-600">
                “{row.reason}”{row.setBy ? `, ${row.setBy}` : ''}
              </span>
            </li>
          ))}
        </ul>
        {history?.length === 0 ? <p className="mt-3 text-sm text-gray-600">No prices yet.</p> : null}
      </section>

      {choice ? (
        <Dialog title={name} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={() => setChoice(null)}>
          <p className="text-sm text-gray-700">{today ? `Today: ${formatBdt(today.price)}` : 'Not offered today.'}</p>
          {offered ? (
            <Field label="New price in taka">
              <input
                className={inputStyle}
                type="number"
                inputMode="decimal"
                min="1"
                step="any"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                autoFocus
                required
              />
            </Field>
          ) : null}
          {today ? (
            <label className="tap-target flex items-center gap-2 text-sm text-ironman-navy">
              <input type="checkbox" className="h-5 w-5 accent-ironman-red" checked={!offered} onChange={(e) => setOffered(!e.target.checked)} />
              Do not offer this any more
            </label>
          ) : null}
          <ReasonField value={reason} onChange={setReason} often={REASONS} />
        </Dialog>
      ) : null}
    </div>
  )
}
