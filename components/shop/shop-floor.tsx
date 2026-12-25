'use client'

import { useState } from 'react'
import { AllPlaces } from '@/components/shop/all-places'
import { BagsIn } from '@/components/shop/bags-in'
import { Board } from '@/components/shop/board'
import { FinalCheck } from '@/components/shop/final-check'
import { FindTag } from '@/components/shop/find-tag'
import { IroningCounts } from '@/components/shop/ironing-counts'
import { Limits } from '@/components/shop/limits'
import { MyIroning } from '@/components/shop/my-ironing'
import { MyWashing } from '@/components/shop/my-washing'
import { Parcels } from '@/components/shop/parcels'
import { SinglePieces } from '@/components/shop/single-pieces'
import { Stains } from '@/components/shop/stains'
import { mainButton, plainButton } from '@/components/ui/form'
import { useRight } from '@/lib/auth-store'

/** Everybody in the shop sees the part that is theirs. The shift lead can stand in for the packer. */
export function ShopFloor() {
  const leads = useRight('LEAD_SHOP')
  const washes = useRight('WASH')
  const irons = useRight('IRON')
  const packs = useRight('PACK')
  const looksAtStains = useRight('CONDITION')
  const seesPlaces = useRight('SEE_PLACES')
  const setsLimits = useRight('LIMITS')
  const [chosen, setChosen] = useState<string | null>(null)

  const pages = [
    ...(leads ? [{ name: 'Board', page: <Board /> }, { name: 'Bags in', page: <BagsIn /> }] : []),
    ...(looksAtStains && !leads ? [{ name: 'Stains and photos', page: <Stains /> }] : []),
    ...(looksAtStains ? [{ name: 'Single pieces', page: <SinglePieces title="Single pieces" empty="No piece goes its own way now." /> }] : []),
    ...(washes && !leads ? [{ name: 'Washing', page: <MyWashing /> }] : []),
    ...(irons && !leads ? [{ name: 'My ironing', page: <MyIroning /> }, { name: 'My count', page: <IroningCounts onlyMine /> }] : []),
    ...(packs ? [{ name: 'Final check', page: <FinalCheck /> }, { name: 'Parcels', page: <Parcels /> }, { name: 'Ironing count', page: <IroningCounts /> }] : []),
    ...(seesPlaces ? [{ name: 'All pieces', page: <AllPlaces /> }] : []),
    ...(setsLimits ? [{ name: 'Limits', page: <Limits /> }] : [])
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
      <FindTag />
      {shown?.page}
    </div>
  )
}
