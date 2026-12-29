'use client'

import { useSearchParams } from 'next/navigation'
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
import { NotSent } from '@/components/shop/not-sent'
import { Parcels } from '@/components/shop/parcels'
import { ShownPiece, useSeesEveryPiece } from '@/components/shop/shown-piece'
import { SinglePieces } from '@/components/shop/single-pieces'
import { Stains } from '@/components/shop/stains'
import { plainButton } from '@/components/ui/form'
import { useAuthStore, useRight } from '@/lib/auth-store'
import { menuOf } from '@/lib/menu'

/** Everybody in the shop sees the part that is theirs. Who has several roles sees the pages of all of them. What has a page of its own in the menu is not here as well. */
export function ShopFloor() {
  const leads = useRight('LEAD_SHOP')
  const user = useAuthStore((state) => state.user)
  // The board has everything for who leads. An own list only for somebody whose work it really is
  const washes = useRight('WASH') && (!leads || Boolean(user?.work?.includes('WASH')))
  const irons = useRight('IRON') && (!leads || Boolean(user?.work?.includes('IRON')))
  const packs = useRight('PACK')
  const looksAtStains = useRight('CONDITION')
  const seesPlaces = useRight('SEE_PLACES')
  const seesIroning = useRight('SEE_IRONING')
  const setsLimits = useRight('LIMITS')
  const [chosen, setChosen] = useState<string | null>(null)
  // A message about an order opens the first list, which is the one with the work
  const asks = useSearchParams()
  const order = asks.get('order') ?? asks.get('piece')
  const opensPieces = useSeesEveryPiece()
  const [asked, setAsked] = useState(order)
  if (order !== asked) {
    setAsked(order)
    setChosen(null)
  }
  const menu = menuOf(user).map((item) => item.href)

  const pages = [
    ...(leads ? [{ name: 'Board', page: <Board /> }, { name: 'Bags in', page: <BagsIn /> }] : []),
    ...(looksAtStains && !leads ? [{ name: 'Stains and photos', page: <Stains /> }] : []),
    ...(looksAtStains ? [{ name: 'Single pieces', page: <SinglePieces title="Single pieces" empty="No piece goes its own way now." /> }] : []),
    ...(washes ? [{ name: 'Washing', page: <MyWashing /> }] : []),
    ...(irons ? [{ name: 'My ironing', page: <MyIroning /> }, { name: 'My count', page: <IroningCounts onlyMine /> }] : []),
    ...(packs ? [{ name: 'Final check', page: <FinalCheck /> }, { name: 'Parcels', page: <Parcels /> }] : []),
    ...(seesIroning && !menu.includes('/admin/ironing') ? [{ name: 'Ironing count', page: <IroningCounts /> }] : []),
    ...(seesPlaces && !menu.includes('/admin/pieces') ? [{ name: 'All pieces', page: <AllPlaces /> }] : []),
    ...(setsLimits ? [{ name: 'Limits', page: <Limits /> }] : [])
  ]
  const shown = pages.find((one) => one.name === chosen) ?? pages[0]
  // The board has a lot of small cards, and every other page is one list to read
  const isWide = shown?.name === 'Board'

  return (
    <div className={isWide ? undefined : 'max-w-3xl'}>
      {pages.length > 1 ? (
        // On a phone one row that a finger pushes to the side, so that the work is on the first screen
        <div className="mb-5 flex gap-2.5 max-sm:-mx-4 max-sm:-mt-1 max-sm:mb-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:py-1 max-sm:[scrollbar-width:none] sm:flex-wrap" role="group" aria-label="Pages of the shop">
          {pages.map(({ name }) => (
            <button key={name} type="button" aria-pressed={name === shown.name} onClick={() => setChosen(name)} className={`${plainButton} max-sm:flex-none`}>
              {name}
            </button>
          ))}
        </div>
      ) : null}
      <div className="max-w-3xl">
        <FindTag isFolded={leads} />
        <NotSent />
        {opensPieces ? <ShownPiece key={order} /> : null}
      </div>
      <div key={order}>{shown?.page}</div>
    </div>
  )
}
