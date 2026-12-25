import { Icon } from '@/components/ui/icon'

type MetricCardProps = { label: string; value: string; icon: string }

export function MetricCard({ label, value, icon }: MetricCardProps) {
  return (
    <div className="card grid grid-cols-[minmax(0,1fr)_auto] content-start items-start gap-x-2 p-4 sm:p-5">
      <p className="whitespace-nowrap text-xl font-bold leading-[2.75rem] sm:text-3xl sm:leading-[2.75rem]">{value}</p>
      <span className="tile">
        <Icon name={icon} className="h-5 w-5" aria-hidden />
      </span>
      <p className="col-span-2 mt-2 text-sm text-muted">{label}</p>
    </div>
  )
}
