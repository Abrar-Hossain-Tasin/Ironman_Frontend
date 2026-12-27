'use client'

import { useState } from 'react'
import { MessageEditor } from '@/components/admin/message-editor'
import { PolicyEditor } from '@/components/admin/policy-editor'
import { ShopIdentity } from '@/components/admin/shop-identity'
import { SiteTextEditor } from '@/components/admin/site-text-editor'
import { WordLists } from '@/components/admin/word-lists'
import { mainButton, plainButton } from '@/components/ui/form'

const pages = [
  { name: 'Name and look', Page: ShopIdentity },
  { name: 'Texts of the website', Page: SiteTextEditor },
  { name: 'Policies', Page: PolicyEditor },
  { name: 'Messages to customers', Page: MessageEditor },
  { name: 'Lists', Page: WordLists }
]

/** How the shop shows itself. All of it counts as soon as it is saved, without a new version of the website. */
export function ShopFacePage() {
  const [shown, setShown] = useState(0)
  const { Page } = pages[shown]
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        {pages.map(({ name }, index) => (
          <button key={name} type="button" aria-pressed={index === shown} className={index === shown ? mainButton : plainButton} onClick={() => setShown(index)}>
            {name}
          </button>
        ))}
      </div>
      <Page />
    </>
  )
}
