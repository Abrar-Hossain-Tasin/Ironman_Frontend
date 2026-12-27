'use client'

import Link from 'next/link'
import { Phone } from 'lucide-react'
import { useShopNumbers } from '@/components/layout/shop-facts'
import { plainButton } from '@/components/ui/form'
import { localPhone } from '@/lib/utils'

const rules = [
  { href: '/legal/terms', label: 'Terms of Service' },
  { href: '/legal/refund-policy', label: 'Refund Policy' },
  { href: '/legal/privacy', label: 'Privacy Policy' }
]

/** Under every page of a customer: how to reach a person, and the rules. */
export function ShopHelp() {
  const phone = useShopNumbers()?.shopPhone
  return (
    <footer className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line pt-4" aria-label="Help">
      {phone ? (
        <a href={`tel:${phone}`} className={`${plainButton} min-h-12`}>
          <Phone className="h-5 w-5 flex-none" aria-hidden />
          <span>
            Call the shop: <span className="whitespace-nowrap">{localPhone(phone)}</span>
          </span>
        </a>
      ) : null}
      <nav aria-label="Policies" className="flex flex-wrap gap-x-5">
        {rules.map((rule) => (
          <Link key={rule.href} href={rule.href} className="flex min-h-11 items-center text-sm text-muted hover:text-ironman-red-dark hover:underline">
            {rule.label}
          </Link>
        ))}
      </nav>
    </footer>
  )
}
