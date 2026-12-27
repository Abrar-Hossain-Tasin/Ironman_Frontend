import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/utils'

type MetricCardProps = {
  label: string
  value: string
  icon: string
  /** The list that was counted. */
  href?: string
}

const card = 'card grid grid-cols-[minmax(0,1fr)_auto] content-start items-start gap-x-2 p-4 sm:p-5'

export function MetricCard({ label, value, icon, href }: MetricCardProps) {
  const content = (
    <>
      <span className="whitespace-nowrap text-xl font-bold leading-[2.75rem] sm:text-3xl sm:leading-[2.75rem]">{value}</span>
      <span className="tile">
        <Icon name={icon} className="h-5 w-5" aria-hidden />
      </span>
      <span className="col-span-2 mt-2 flex items-end justify-between gap-1 text-sm text-muted">
        <span className="min-w-0">{label}</span>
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
