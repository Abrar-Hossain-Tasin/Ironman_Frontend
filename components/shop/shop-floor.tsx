'use client'

import { BagsIn } from '@/components/shop/bags-in'
import { ComesLater } from '@/components/ui/comes-later'
import { useRight } from '@/lib/auth-store'

/** Everybody in the shop sees the part that is theirs. */
export function ShopFloor() {
  const leads = useRight('LEAD_SHOP')
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {leads ? <BagsIn /> : null}
      <ComesLater what="The board of the shop" step="step 1.4" />
    </div>
  )
}
