import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/utils'

type MetricCardProps = {
  label: string
  value: string
  icon: string
  /** What the number alone does not say. */
  warn?: string
  /** The list that was counted. */
  href?: string
}

const card = 'card block p-4 sm:p-5'

export function MetricCard({ label, value, icon, warn, href }: MetricCardProps) {
  const content = (
    <>
      {/* A long amount pushes the icon above it. It never lies under the icon */}
      <span className="flex flex-wrap-reverse items-center justify-between gap-x-2">
        <span className="min-w-0 max-w-full py-1 text-xl font-bold sm:text-3xl">{value}</span>
        <span className="tile flex-none">
          <Icon name={icon} className="h-5 w-5" aria-hidden />
        </span>
      </span>
      <span className="mt-2 flex items-end justify-between gap-1 text-sm text-muted">
        <span className="min-w-0">
          <span className="block">{label}</span>
          {warn ? <span className="block font-bold text-warn">{warn}</span> : null}
        </span>
        {href ? <ChevronRight className="h-5 w-5 flex-none" aria-hidden /> : null}
      </span>
    </>
  )
  return href ? (
    <Link href={href} className={cn(card, 'hover:text-ironman-red-dark')}>
      {content}
    </Link>
  ) : (
    <div className={card}>{content}</div>
  )
}
