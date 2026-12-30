'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AreaLine } from '@/components/layout/shop-facts'
import { BackAfter, DeliveryPrice } from '@/components/orders/delivery-price'
import { ClothIcon } from '@/components/ui/cloth-icon'
import { mainButton, plainButton } from '@/components/ui/form'
import { PricingTable } from '@/components/ui/pricing-table'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { loadPrices, type PriceList } from '@/lib/landing'
import { formatBdt } from '@/lib/utils'

/**
 * Every price. A table on a big screen, and a box for each cloth on a phone, where a table would not fit.
 *
 * @param given what the server of the website has loaded already, so that it stands in the page for search engines too
 */
export function PublicPrices({ given = null }: { given?: PriceList | null }) {
  const [list, setList] = useState<PriceList | null>(given)
  const [error, setError] = useState<string | null>(null)
  const [asked, setAsked] = useState(0)
  const reload = () => setAsked((times) => times + 1)

  useEffect(() => {
    if (given) return
    loadPrices(apiFetch)
      .then((loaded) => {
        setList(loaded)
        setError(null)
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'The price list could not be loaded.'))
  }, [asked, given])

  function show(cloth: string) {
    const card = document.getElementById(`price-${cloth}`)
    card?.scrollIntoView()
    card?.focus({ preventScroll: true })
  }

  if (error) return <LoadError text={error} onRetry={reload} />
  // As high as the screen, so that the end of the page does not jump away when the prices are here
  if (!list) return <div className="min-h-dvh"><TableSkeleton rows={6} /></div>

  return (
    <>
      <AreaLine given={list.areas} className="mb-4 text-lg" />
      <DeliveryPrice numbers={list.numbers} className="note-good mb-6 font-bold" />
      <BackAfter services={list.categories} className="mb-6" />
      <div className="hidden md:block">
        <PricingTable {...list} />
      </div>
      <Link href="/customer/orders/new" className={`${mainButton} mb-5 w-full md:hidden`}>
        Book a pickup
      </Link>
      {/* The list is long on a phone. One row that a finger pushes to the side leads to each cloth */}
      <nav aria-label="Clothing" className="-mx-4 mb-5 flex gap-2.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:hidden">
        {list.clothingTypes.map((clothing) => (
          <button key={clothing.id} type="button" className={`${plainButton} flex-none`} onClick={() => show(clothing.id)}>
            <ClothIcon name={clothing.name} className="h-5 w-5" />
            {clothing.name}
          </button>
        ))}
      </nav>
      <ul className="space-y-5 md:hidden">
        {list.clothingTypes.map((clothing) => (
          <li key={clothing.id} id={`price-${clothing.id}`} tabIndex={-1} className="card scroll-mt-24 p-5">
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
                  <div key={category.id} className="flex flex-wrap justify-between gap-x-3 py-2">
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
