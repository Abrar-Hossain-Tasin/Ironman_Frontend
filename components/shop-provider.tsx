'use client'

import { useEffect, useState } from 'react'
import { apiFetch, endpoints } from '@/lib/api'
import { colorVariables } from '@/lib/colors'
import { isApp } from '@/lib/phone'
import { keepShop, learnShop, readKeptShop, useShop } from '@/lib/shop'
import type { ShopFace } from '@/types/shop'

const variables = ['navy', 'navy-dark', 'muted', 'edge', 'red', 'red-dark', 'tint'].map((name) => `--${name}`)

/** The name, the colours and the own texts of the shop, for everything below it. @param given From the server of the website. Null: the browser asks */
export function ShopProvider({ given = null }: { given?: ShopFace | null }) {
  // Before anything else is drawn, so the first picture has the right name already
  useState(() => learnShop(given))
  const shop = useShop()

  useEffect(() => {
    if (given) return learnShop(given)
    if (isApp) readKeptShop()
    apiFetch<ShopFace>(endpoints.shop).then(
      (answer) => {
        learnShop(answer)
        if (isApp) keepShop(answer)
      },
      () => {} // without internet everything stays as it is
    )
  }, [given])

  useEffect(() => {
    if (!shop) return
    const own = colorVariables(shop)
    const { style } = document.documentElement
    for (const name of variables) {
      if (own[name]) style.setProperty(name, own[name])
      else style.removeProperty(name)
    }
  }, [shop])

  return null
}
