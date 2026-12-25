'use client'

import Link from 'next/link'
import { useState } from 'react'
import { AdminPricing } from '@/components/admin/admin-pricing'
import { ClothTypes } from '@/components/admin/cloth-types'
import { ShopNumbers } from '@/components/admin/shop-numbers'
import { mainButton, plainButton } from '@/components/ui/form'

const pages = ['Price per piece', 'Cloth types', 'Delivery and other numbers'] as const

/** Everything that decides what an order costs. */
export function Prices() {
  const [shown, setShown] = useState<(typeof pages)[number]>('Price per piece')
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        {pages.map((name) => (
          <button key={name} type="button" aria-pressed={name === shown} className={name === shown ? mainButton : plainButton} onClick={() => setShown(name)}>
            {name}
          </button>
        ))}
        <Link href="/admin/pricing/print" className={`${plainButton} sm:ml-auto`}>
          Price list in Bangla to print
        </Link>
      </div>
      {shown === 'Price per piece' ? <AdminPricing /> : shown === 'Cloth types' ? <ClothTypes onPrices={() => setShown('Price per piece')} /> : <ShopNumbers />}
    </>
  )
}
