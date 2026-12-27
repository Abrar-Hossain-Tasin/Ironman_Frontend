'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { mainButton, plainButton } from '@/components/ui/form'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { apiFetch, endpoints } from '@/lib/api'
import { today } from '@/lib/days'
import { inLanguage, useShop } from '@/lib/shop'
import { localPhone } from '@/lib/utils'
import type { AreaResponse, ClothingType, PricingCell, ServiceCategory, ShopNumbersResponse } from '@/types'

type All = { services: ServiceCategory[]; clothes: ClothingType[]; prices: PricingCell[]; numbers: ShopNumbersResponse; areas: AreaResponse[] }

/** One page in Bangla for the wall and for customers who do not use a phone. The prices are the ones of today, with the digits of the website and the app. */
export function PriceList() {
  const [all, setAll] = useState<All | null>(null)
  const [error, setError] = useState<string | null>(null)
  const shop = useShop()

  useEffect(() => {
    Promise.all([
      apiFetch<ServiceCategory[]>(endpoints.categories),
      apiFetch<ClothingType[]>(endpoints.clothingTypes),
      apiFetch<PricingCell[]>(endpoints.pricing),
      apiFetch<ShopNumbersResponse>(endpoints.shopNumbers),
      apiFetch<AreaResponse[]>(endpoints.areas)
    ]).then(
      ([services, clothes, prices, numbers, areas]) => setAll({ services, clothes, prices, numbers, areas }),
      (err) => setError(err instanceof Error ? err.message : 'The prices could not be loaded.')
    )
  }, [])

  if (!all) return <div className="p-6">{error ? <p className="font-semibold text-bad">{error}</p> : <DetailSkeleton />}</div>
  const { services, clothes, prices, numbers, areas } = all
  const priceOf = (cloth: string, service: string) => prices.find((cell) => cell.clothingTypeId === cloth && cell.serviceCategoryId === service)?.price
  const shownClothes = clothes.filter((cloth) => prices.some((cell) => cell.clothingTypeId === cloth.id))
  const shownServices = services.filter((service) => prices.some((cell) => cell.serviceCategoryId === service.id))
  const fast = shownServices.filter((service) => service.sameDayHours)
  const [year, month, day] = today().split('-')
  return (
    <main className="mx-auto max-w-3xl bg-white p-6 text-gray-900 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap gap-2 print:hidden">
        <button type="button" className={mainButton} onClick={() => window.print()}>
          Print
        </button>
        <Link href="/admin/pricing" className={`${plainButton} inline-flex items-center`}>
          Back to the prices
        </Link>
      </div>
      <div lang="bn">
        <h1 className="text-3xl font-bold">{inLanguage('bn', shop?.name, shop?.nameBn) ?? 'আয়রনম্যান লন্ড্রি'}</h1>
        <p className="mt-1 text-xl font-semibold">মূল্য তালিকা, প্রতি পিস, টাকায়</p>
        <div className="mt-4 overflow-x-auto print:overflow-visible">
          <table className="w-full border-collapse text-lg">
            <thead>
              <tr>
                <th className="border border-gray-400 px-3 py-2 text-left">কাপড়</th>
                {shownServices.map((service) => (
                  <th key={service.id} className="border border-gray-400 px-3 py-2">
                    {service.nameBn}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shownClothes.map((cloth) => (
                <tr key={cloth.id} className="break-inside-avoid">
                  <th className="border border-gray-400 px-3 py-2 text-left font-semibold">{cloth.nameBn}</th>
                  {shownServices.map((service) => (
                    <td key={service.id} className="border border-gray-400 px-3 py-2 text-center">
                      {priceOf(cloth.id, service.id) ?? '–'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-4 list-inside list-disc space-y-1 text-lg">
          <li>
            {numbers.deliveryCharge > 0 ? `কাপড় নেওয়া ও পৌঁছে দেওয়া একসঙ্গে ${numbers.deliveryCharge} টাকা। ${numbers.freeDeliveryFrom} টাকা বা তার বেশি কাজ হলে ফ্রি।` : 'কাপড় নেওয়া ও পৌঁছে দেওয়া ফ্রি।'}
          </li>
          <li>{shownServices.map((service) => `${service.nameBn}: ${service.serviceDays} দিন`).join(', ')}।</li>
          {numbers.sameDay && fast.length ? (
            <li>
              একই দিনে ফেরত ({fast.map((service) => service.nameBn).join(', ')}): {numbers.sameDay.type === 'percent' ? `কাজের দামের ${numbers.sameDay.value}% অতিরিক্ত` : `প্রতি অর্ডারে ${numbers.sameDay.value} টাকা অতিরিক্ত`}।
            </li>
          ) : null}
          <li>
            কাপড় হারালে বা নষ্ট হলে আজকের দাম অনুযায়ী ক্ষতিপূরণ, সর্বোচ্চ সেই কাপড়ের কাজের দামের {numbers.lossFactor} গুণ, এবং কাজের দাম ফেরত।
          </li>
          {areas.length ? <li>আমরা যাই: {areas.map((area) => area.nameBn).join(', ')}।</li> : null}
        </ul>
        <p className="mt-6 text-lg">
          {numbers.shopPhone ? `ফোন: ${localPhone(numbers.shopPhone)}। ` : ''}
          {numbers.bkashNumber ? `বিকাশ: ${localPhone(numbers.bkashNumber)}। ` : ''}
          তারিখ: {`${day}/${month}/${year}`}
        </p>
      </div>
    </main>
  )
}
