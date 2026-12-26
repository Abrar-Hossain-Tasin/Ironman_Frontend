import Link from 'next/link'
import { MapPin } from 'lucide-react'
import { Logo } from '@/components/layout/logo'
import { ShopContact } from '@/components/layout/shop-facts'

const groups = [
  {
    title: 'Explore',
    links: [
      { href: '/', label: 'Home' },
      { href: '/pricing', label: 'Prices' },
      { href: '/track', label: 'Track your order' }
    ]
  },
  {
    title: 'Policies',
    links: [
      { href: '/legal/terms', label: 'Terms of Service' },
      { href: '/legal/privacy', label: 'Privacy Policy' },
      { href: '/legal/refund-policy', label: 'Refund Policy' }
    ]
  }
]
const linkStyle = 'flex min-h-11 flex-1 items-center rounded-lg text-sm hover:text-ironman-red-dark hover:underline'

export function SiteFooter() {
  return (
    <footer className="container-page pb-6 pt-16">
      <div className="card grid grid-cols-2 gap-8 p-6 sm:p-8 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
        <div className="col-span-2 lg:col-span-1">
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-muted">Professional laundry, ironing and dry cleaning, with pickup and return at your door.</p>
        </div>
        {groups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="label mb-1">{group.title}</h2>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkStyle}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="col-span-2 lg:col-span-1">
          <h2 className="label mb-1">Contact</h2>
          <ul>
            <li className="flex min-h-11 items-center gap-3 text-sm">
              <MapPin className="h-5 w-5 flex-none text-ironman-red" aria-hidden />
              Dhaka, Bangladesh
            </li>
            <ShopContact className={linkStyle} />
          </ul>
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-muted">© {new Date().getFullYear()} IRONMAN Laundry</p>
    </footer>
  )
}
