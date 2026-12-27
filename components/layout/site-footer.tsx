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
const linkStyle = 'flex min-h-11 min-w-0 flex-1 [overflow-wrap:anywhere] items-center rounded-lg text-sm text-white/80 outline-white hover:text-white hover:underline'
const headingStyle = 'mb-2 font-bold'

export function SiteFooter() {
  return (
    <footer className="bg-ironman-navy-dark text-white">
      <div className="container-page grid grid-cols-2 gap-8 py-12 sm:py-16 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
        <div className="col-span-2 lg:col-span-1">
          <Logo onDark />
          <p className="mt-5 max-w-xs text-sm text-white/80">Professional laundry, ironing and dry cleaning, with pickup and return at your door.</p>
        </div>
        {groups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className={headingStyle}>{group.title}</h2>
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
          <h2 className={headingStyle}>Contact</h2>
          <ul>
            <li className="flex min-h-11 items-center gap-3 text-sm text-white/80">
              <MapPin className="h-5 w-5 flex-none" aria-hidden />
              Dhaka, Bangladesh
            </li>
            <ShopContact className={linkStyle} />
          </ul>
        </div>
      </div>
      <div className="border-t border-white/15">
        <p className="container-page py-5 text-sm text-white/70">© {new Date().getFullYear()} IRONMAN Laundry</p>
      </div>
    </footer>
  )
}
