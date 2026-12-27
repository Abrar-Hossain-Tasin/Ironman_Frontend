'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Mail, Phone } from 'lucide-react'
import { apiFetch, endpoints } from '@/lib/api'
import { cn, formatBdt, localPhone } from '@/lib/utils'
import type { ShopNumbersResponse } from '@/types'

let asked: Promise<ShopNumbersResponse> | null = null

/** The numbers of the shop, asked once for each visit of the website. */
export function useShopNumbers() {
  const [numbers, setNumbers] = useState<ShopNumbersResponse | null>(null)
  useEffect(() => {
    asked ??= apiFetch<ShopNumbersResponse>(endpoints.shopNumbers)
    asked.then(setNumbers, () => { asked = null })
  }, [])
  return numbers
}

/** The rule in the settings, so that no page promises something else than the booking. */
export function ShopFact({ of }: { of: 'extraTripCharge' | 'lossFactor' | 'claimHours' | 'answerHours' | 'searchHours' | 'doorWaitMinutes' | 'refundDays' }) {
  const numbers = useShopNumbers()
  if (!numbers) return <>…</>
  return <strong>{of === 'extraTripCharge' ? formatBdt(numbers[of]) : numbers[of]}</strong>
}

/** What pickup and return cost at the moment. */
export function DeliveryRule() {
  const numbers = useShopNumbers()
  if (!numbers) return <p>…</p>
  if (numbers.deliveryCharge === 0) return <p>Pickup and return are free.</p>
  return (
    <p>
      Pickup and return cost <strong>{formatBdt(numbers.deliveryCharge)}</strong> in total. They are free for orders with <strong>{formatBdt(numbers.freeDeliveryFrom)}</strong> or more of work.
    </p>
  )
}

/** Only while it can be booked. */
export function SameDayRule() {
  return useShopNumbers()?.sameDay ? (
    <p>For a higher price you can get your clothes back on the day of the pickup, as long as we have room. If we bring them back later than that day, you do not pay the extra price. It stays if you choose a later time yourself or nobody is at home.</p>
  ) : null
}

/** The number of the shop, as it stands on its card. Nothing while the office has not entered one. */
export function ShopPhone({ className, children }: { className?: string; children?: ReactNode }) {
  const phone = useShopNumbers()?.shopPhone
  return phone ? (
    <a href={`tel:${phone}`} className={cn('plate', className)}>
      <Phone className="h-5 w-5 flex-none text-ironman-red" aria-hidden />
      <span>
        {children} <span className="whitespace-nowrap">{localPhone(phone)}</span>
      </span>
    </a>
  ) : null
}

/** How to reach the shop. A line without a number or an address is left out. */
export function ShopContact({ className }: { className?: string }) {
  const numbers = useShopNumbers()
  return (
    <>
      {numbers?.shopPhone ? (
        <li className="flex items-center gap-3">
          <Phone className="h-5 w-5 flex-none" aria-hidden />
          <a href={`tel:${numbers.shopPhone}`} className={className}>{localPhone(numbers.shopPhone)}</a>
        </li>
      ) : null}
      {numbers?.shopEmail ? (
        <li className="flex items-center gap-3">
          <Mail className="h-5 w-5 flex-none" aria-hidden />
          <a href={`mailto:${numbers.shopEmail}`} className={className}>{numbers.shopEmail}</a>
        </li>
      ) : null}
    </>
  )
}
