import { Bell } from 'lucide-react'
import { useLocale } from 'next-intl'
import { Logo } from '@/components/layout/logo'
import { OrderTrack } from '@/components/orders/order-track'
import { HeroDrawing } from '@/components/public/drawings'
import { ClothIcon } from '@/components/ui/cloth-icon'
import { StatusBadge } from '@/components/ui/status-badge'
import { nameIn, pricesOf, type LandingData } from '@/lib/landing'
import { cn, formatBdt } from '@/lib/utils'
import type { Drawing, OrderStatus } from '@/types'

/** What the order in the phone is doing while a drawing is shown. */
const doing: Record<Drawing, OrderStatus> = { iron: 'ironing', van: 'out_for_delivery', machine: 'cleaning' }

/** The app as a customer sees it, with real prices. Only to look at: people who hear the page are told the same beside it. */
export function PhonePreview({ drawing, data, className }: { drawing: Drawing; data: LandingData | null; className?: string }) {
  const language = useLocale()
  const all = data ? pricesOf(data) : []
  // The service that most people book. If the shop has stopped it, the first one
  const shown = (all.find(({ work }) => work.code === 'wash_iron') ?? all[0])?.work
  const prices = all.filter(({ work }) => work === shown).slice(0, 3)
  return (
    <div className={cn('w-[17.5rem] rounded-[2.75rem] bg-ironman-navy-dark p-2.5 shadow-over ring-1 ring-white/40', className)} aria-hidden>
      <div className="min-h-[34rem] overflow-hidden rounded-[2.2rem] bg-page text-ironman-navy">
        <div className="navy px-4 pb-3 pt-3">
          <span className="mx-auto mb-3 block h-5 w-20 rounded-full bg-ironman-navy-dark" />
          <div className="flex items-center justify-between">
            <Logo onDark className="w-28" />
            <span className="grid h-9 w-9 place-items-center rounded-full border border-white/60">
              <Bell className="h-4 w-4" />
            </span>
          </div>
        </div>
        <div className="space-y-3 p-3">
          <div className="grid h-36 place-items-center rounded-xl bg-ironman-tint">
            {(Object.keys(doing) as Drawing[]).map((one) => (
              <HeroDrawing key={one} drawing={one} className={cn('h-24 transition-all [grid-area:1/1]', one === drawing ? 'delay-150 duration-300' : 'translate-x-6 opacity-0 duration-150')} />
            ))}
          </div>
          <div className="card p-3.5">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <p className="whitespace-nowrap text-sm font-bold">An example order</p>
              <StatusBadge status={doing[drawing]} />
            </div>
            <OrderTrack status={doing[drawing]} />
            <p className="mt-1 text-xs text-muted">Return: tomorrow, 10 am – 12 pm</p>
          </div>
          {prices.length ? (
            <ul className="card lines px-3.5">
              {prices.map(({ cloth, price }) => (
                <li key={cloth.id} className="flex items-center gap-2.5 py-2.5 text-sm">
                  <ClothIcon name={cloth.name} className="h-5 w-5 flex-none text-ironman-red" />
                  <span className="min-w-0 flex-1 truncate" translate="no">
                    {nameIn(cloth, language)}
                  </span>
                  <span className="font-bold">{formatBdt(price)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  )
}
