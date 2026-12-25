'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ClothIcon } from '@/components/ui/cloth-icon'
import { mainButton } from '@/components/ui/form'
import { PricingTable } from '@/components/ui/pricing-table'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch, endpoints } from '@/lib/api'
import { formatBdt } from '@/lib/utils'
import type { ClothingType, PricingCell, ServiceCategory } from '@/types'

type PriceList = { categories: ServiceCategory[]; clothingTypes: ClothingType[]; pricing: PricingCell[] }

/** Every price. A table on a big screen, and a box for each cloth on a phone, where a table would not fit. */
export function PublicPrices() {
  const [list, setList] = useState<PriceList | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([apiFetch<ServiceCategory[]>(endpoints.categories), apiFetch<ClothingType[]>(endpoints.clothingTypes), apiFetch<PricingCell[]>(endpoints.pricing)])
      .then(([categories, clothingTypes, pricing]) => setList({ categories, clothingTypes, pricing }))
      .catch((err) => setError(err instanceof Error ? err.message : 'The price list could not be loaded.'))
  }, [])

  if (error) return <p className="note-bad font-bold">{error}</p>
  // As high as the screen, so that the end of the page does not jump away when the prices are here
  if (!list) return <div className="min-h-dvh"><TableSkeleton rows={6} /></div>

  return (
    <>
      <div className="hidden md:block">
        <PricingTable {...list} />
      </div>
      <ul className="space-y-5 md:hidden">
        {list.clothingTypes.map((clothing) => (
          <li key={clothing.id} className="card p-5">
            <h2 className="flex items-center gap-3 text-lg font-bold">
              <span className="tile">
                <ClothIcon name={clothing.name} className="h-5 w-5" />
              </span>
              {clothing.name}
            </h2>
            <dl className="lines mt-3">
              {list.categories.map((category) => {
                const cell = list.pricing.find((one) => one.clothingTypeId === clothing.id && one.serviceCategoryId === category.id)
                return cell ? (
                  <div key={category.id} className="flex justify-between gap-3 py-2">
                    <dt>{category.name}</dt>
                    <dd className="font-bold">{formatBdt(cell.price)}</dd>
                  </div>
                ) : null
              })}
            </dl>
          </li>
        ))}
      </ul>
      <Link href="/customer/orders/new" className={`${mainButton} mt-8 w-full sm:w-auto`}>
        Book a pickup
      </Link>
    </>
  )
}
