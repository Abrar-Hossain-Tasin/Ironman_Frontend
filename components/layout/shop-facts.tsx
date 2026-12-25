'use client'

import { useEffect, useState } from 'react'
import { Mail, Phone } from 'lucide-react'
import { apiFetch, endpoints } from '@/lib/api'
import { formatBdt, localPhone } from '@/lib/utils'
import type { ShopNumbersResponse } from '@/types'

let asked: Promise<ShopNumbersResponse> | null = null

/** The numbers of the shop, asked once for each visit of the website. */
function useShopNumbers() {
  const [numbers, setNumbers] = useState<ShopNumbersResponse | null>(null)
  useEffect(() => {
    asked ??= apiFetch<ShopNumbersResponse>(endpoints.shopNumbers)
    asked.then(setNumbers, () => { asked = null })
  }, [])
  return numbers
}

/** The rule in the settings, so that no page promises something else than the booking. */
export function ShopFact({ of }: { of: 'deliveryCharge' | 'freeDeliveryFrom' | 'extraTripCharge' | 'lossFactor' | 'claimHours' }) {
  const numbers = useShopNumbers()
  if (!numbers) return <>…</>
  return <strong>{of === 'lossFactor' || of === 'claimHours' ? numbers[of] : formatBdt(numbers[of])}</strong>
}

/** How to reach the shop. A line without a number or an address is left out. */
export function ShopContact({ className }: { className?: string }) {
  const numbers = useShopNumbers()
  return (
    <>
      {numbers?.shopPhone ? (
        <li className="flex items-center gap-3">
          <Phone className="h-4 w-4 flex-shrink-0 text-ironman-red" aria-hidden />
          <a href={`tel:${numbers.shopPhone}`} className={className}>{localPhone(numbers.shopPhone)}</a>
        </li>
      ) : null}
      {numbers?.shopEmail ? (
        <li className="flex items-center gap-3">
          <Mail className="h-4 w-4 flex-shrink-0 text-ironman-red" aria-hidden />
          <a href={`mailto:${numbers.shopEmail}`} className={className}>{numbers.shopEmail}</a>
        </li>
      ) : null}
    </>
  )
}
