'use client'

import { useEffect } from 'react'
import { useLocale } from 'next-intl'
import { apiFetch, endpoints } from '@/lib/api'
import { keepNames, readKeptNames } from '@/lib/words/names'

type Named = { name: string; nameBn: string }

/** Loads the Bangla names that the owner has written in the settings. Shows nothing. */
export function NamesInBangla() {
  const language = useLocale()

  useEffect(() => {
    if (language !== 'bn') return
    readKeptNames()
    Promise.all([endpoints.clothingTypes, endpoints.categories, '/services/areas'].map((path) => apiFetch<Named[]>(path)))
      .then((lists) => keepNames(lists.flat().filter((one) => one.nameBn).map((one) => [one.name, one.nameBn])))
      .catch(() => {}) // without internet the kept ones are good enough
  }, [language])

  return null
}
