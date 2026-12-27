import { Check } from 'lucide-react'
import { momentText } from '@/lib/days'
import { orderStatuses, partNames, partSteps, stopStates } from '@/lib/orders'
import { cn, statusLabel } from '@/lib/utils'
import type { OrderStatus, PartStep, PublicTrackingEvent, StopState, TrackingEvent } from '@/types'

type TrackingTimelineProps = {
  events: (PublicTrackingEvent & Partial<TrackingEvent>)[]
}

/** What every order still has before it, whatever it is. Which steps it needs in the shop depends on the services. */
const milestones: OrderStatus[] = ['picked_up', 'in_shop', 'ready', 'out_for_delivery', 'delivered']
const order = Object.keys(orderStatuses)

function wordsOf(event: PublicTrackingEvent) {
  if (event.part) return `${partNames[event.part]}: ${partSteps[event.status as PartStep]?.label ?? statusLabel(event.status)}`
  return orderStatuses[event.status as OrderStatus]?.label ?? stopStates[event.status as StopState]?.label ?? statusLabel(event.status)
}

/** What has happened, then without colour what comes. */
export function TrackingTimeline({ events }: TrackingTimelineProps) {
  // "Nobody home" is something that happened, and not a step of the order
  const now = events.findLast((event) => !event.part && event.status in orderStatuses)?.status ?? 'booked'
  const over = ['delivered', 'closed', 'cancelled'].includes(now)
  const toCome = over ? [] : milestones.filter((status) => order.indexOf(status) > order.indexOf(now))
  const last = events.length - 1

  return (
    <ol>
      {events.map((event, index) => {
        const isNow = index === last && !over
        return (
          <Step key={event.id ?? index} tone={isNow ? 'now' : 'done'} line={index < last || toCome.length > 0} label={wordsOf(event)}>
            {event.description ? <p className="mt-1 whitespace-pre-line text-sm text-muted">{event.description}</p> : null}
            <p className="mt-0.5 text-xs text-muted">
              {momentText(event.timestamp)}
              {event.updatedBy ? `, ${event.updatedBy}` : ''}
            </p>
          </Step>
        )
      })}
      {toCome.map((status, index) => (
        <Step key={status} tone="to-come" line={index < toCome.length - 1} label={orderStatuses[status].label} />
      ))}
    </ol>
  )
}

type StepProps = { tone: 'done' | 'now' | 'to-come'; line: boolean; label: string; children?: React.ReactNode }

function Step({ tone, line, label, children }: StepProps) {
  return (
    <li className="grid grid-cols-[28px_1fr] gap-3" aria-current={tone === 'now' ? 'step' : undefined}>
      <div className="flex flex-col items-center">
        <div
          className={cn(
            'grid h-7 w-7 flex-none place-items-center rounded-full',
            tone === 'done' && 'bg-ironman-red text-white',
            tone === 'now' && 'bg-ironman-red text-white ring-4 ring-ironman-red/20',
            tone === 'to-come' && 'border border-line bg-page text-edge'
          )}
        >
          {tone === 'done' ? <Check className="h-4 w-4" aria-hidden /> : <span className="h-2 w-2 rounded-full bg-current" />}
        </div>
        {line ? <div className={cn('min-h-5 w-1 flex-1', tone === 'done' ? 'bg-ironman-red' : 'bg-line')} /> : null}
      </div>
      <div className="pb-4">
        <p className={cn(tone === 'to-come' ? 'text-muted' : 'font-bold', tone === 'now' && 'text-lg text-ironman-red-dark')}>{label}</p>
        {children}
      </div>
    </li>
  )
}
