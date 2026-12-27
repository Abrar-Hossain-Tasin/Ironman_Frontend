'use client'

import Link from 'next/link'
import { ShopPhone } from '@/components/layout/shop-facts'

const rules = [
  { href: '/legal/terms', label: 'Terms of Service' },
  { href: '/legal/refund-policy', label: 'Refund Policy' },
  { href: '/legal/privacy', label: 'Privacy Policy' }
]

/** Under every page of a customer: how to reach a person, and the rules. */
export function ShopHelp() {
  return (
    <footer className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line pt-4" aria-label="Help">
      <ShopPhone>Call the shop:</ShopPhone>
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
