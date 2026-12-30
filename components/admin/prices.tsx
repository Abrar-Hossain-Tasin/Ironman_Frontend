'use client'

import Link from 'next/link'
import { useState } from 'react'
import { AdminPricing } from '@/components/admin/admin-pricing'
import { ClothTypes } from '@/components/admin/cloth-types'
import { Services } from '@/components/admin/services'
import { ShopNumbers } from '@/components/admin/shop-numbers'
import { plainButton } from '@/components/ui/form'
import { isApp } from '@/lib/phone'

const pages = ['Price per piece', 'Services', 'Clothing types', 'Delivery charges and settings'] as const

/** Everything that decides what an order costs. */
export function Prices() {
  const [shown, setShown] = useState<(typeof pages)[number]>('Price per piece')
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        {pages.map((name) => (
          <button key={name} type="button" aria-pressed={name === shown} className={plainButton} onClick={() => setShown(name)}>
            {name}
          </button>
        ))}
        {/* Android's page window cannot print */}
        {isApp ? null : (
          <Link href="/admin/pricing/print" className={`${plainButton} sm:ml-auto`}>
            Printable price list in Bangla
          </Link>
        )}
      </div>
      {shown === 'Price per piece' ? <AdminPricing /> : shown === 'Services' ? <Services onPrices={() => setShown('Price per piece')} /> : shown === 'Clothing types' ? <ClothTypes onPrices={() => setShown('Price per piece')} /> : <ShopNumbers />}
    </>
  )
}
