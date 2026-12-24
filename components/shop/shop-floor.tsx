'use client'

import { useState } from 'react'
import { BagsIn } from '@/components/shop/bags-in'
import { Board } from '@/components/shop/board'
import { FinalCheck } from '@/components/shop/final-check'
import { MyIroning } from '@/components/shop/my-ironing'
import { Parcels } from '@/components/shop/parcels'
import { ComesLater } from '@/components/ui/comes-later'
import { mainButton, plainButton } from '@/components/ui/form'
import { useRight } from '@/lib/auth-store'

/** Everybody in the shop sees the part that is theirs. The shift lead can stand in for the packer. */
export function ShopFloor() {
  const leads = useRight('LEAD_SHOP')
  const irons = useRight('IRON')
  const packs = useRight('PACK')
  const [chosen, setChosen] = useState<string | null>(null)

  const pages = [
    ...(leads ? [{ name: 'Board', page: <Board /> }, { name: 'Bags in', page: <BagsIn /> }] : []),
    ...(irons && !leads ? [{ name: 'My ironing', page: <MyIroning /> }] : []),
    ...(packs ? [{ name: 'Final check', page: <FinalCheck /> }, { name: 'Parcels', page: <Parcels /> }] : [])
  ]
  const shown = pages.find((one) => one.name === chosen) ?? pages[0]

  return (
    <div className="mx-auto max-w-3xl">
      {pages.length > 1 ? (
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Pages of the shop">
          {pages.map(({ name }) => (
            <button key={name} type="button" aria-pressed={name === shown.name} onClick={() => setChosen(name)} className={name === shown.name ? mainButton : plainButton}>
              {name}
            </button>
          ))}
        </div>
      ) : null}
      {shown?.page ?? <ComesLater what="Stains and delicate pieces" step="part 3" />}
    </div>
  )
}
