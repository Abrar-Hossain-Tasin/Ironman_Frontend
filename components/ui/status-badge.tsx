import { orderStatuses, partSteps, stopStates, type Tone } from '@/lib/orders'
import { cn } from '@/lib/utils'
import type { MessageResponse, OrderStatus, PartStep, PaymentResponse, StopState } from '@/types'

const tones: Record<Tone, { box: string; dot: string }> = {
  gray: { box: 'border-gray-300 bg-gray-100 text-gray-600', dot: 'bg-gray-400' },
  navy: { box: 'border-ironman-navy-200 bg-ironman-navy-50 text-ironman-navy', dot: 'bg-ironman-navy' },
  blue: { box: 'border-blue-200 bg-blue-50 text-blue-700', dot: 'bg-blue-600' },
  cyan: { box: 'border-cyan-200 bg-cyan-50 text-cyan-800', dot: 'bg-cyan-600' },
  purple: { box: 'border-purple-200 bg-purple-50 text-purple-700', dot: 'bg-purple-600' },
  orange: { box: 'border-orange-200 bg-orange-50 text-orange-700', dot: 'bg-orange-500' },
  yellow: { box: 'border-yellow-300 bg-yellow-50 text-yellow-800', dot: 'bg-yellow-500' },
  green: { box: 'border-green-200 bg-green-50 text-green-700', dot: 'bg-green-600' },
  red: { box: 'border-red-200 bg-ironman-red-50 text-ironman-red', dot: 'bg-ironman-red' }
}

/** Something moves at this moment. */
const moving = new Set<string>(['on_the_way_to_pickup', 'cleaning', 'ironing', 'out_for_delivery', 'on_the_way', 'arrived'])

export function Badge({ label, tone, pulse = false, className }: { label: string; tone: Tone; pulse?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.06em]',
        tones[tone].box,
        className
      )}
    >
      <span className="relative flex h-1.5 w-1.5 flex-shrink-0" aria-hidden>
        {pulse ? <span className={cn('absolute inline-flex h-full w-full animate-ping rounded-full opacity-75', tones[tone].dot)} /> : null}
        <span className={cn('relative inline-flex h-1.5 w-1.5 rounded-full', tones[tone].dot)} />
      </span>
      {label}
    </span>
  )
}

const accounts = { active: { label: 'Active', tone: 'green' }, switched_off: { label: 'Switched off', tone: 'gray' } } as const

export function StatusBadge({ status, className }: { status: OrderStatus | 'active' | 'switched_off'; className?: string }) {
  const { label, tone } = status === 'active' || status === 'switched_off' ? accounts[status] : orderStatuses[status]
  return <Badge label={label} tone={tone} pulse={moving.has(status)} className={className} />
}

export function StopBadge({ state }: { state: StopState }) {
  return <Badge {...stopStates[state]} pulse={moving.has(state)} />
}

const payments: Record<PaymentResponse['state'], { label: string; tone: Tone }> = {
  received: { label: 'Received', tone: 'green' },
  to_check: { label: 'Not checked yet', tone: 'yellow' },
  not_found: { label: 'Not found', tone: 'red' },
  struck_out: { label: 'Struck out', tone: 'gray' }
}

export function PaymentBadge({ state }: { state: PaymentResponse['state'] }) {
  return <Badge {...payments[state]} />
}

/** "Sent" only if it really went out. */
export function MessageBadge({ message }: { message: MessageResponse }) {
  if (message.toDo) return <Badge label="Please call" tone="red" />
  if (message.toldBy) return <Badge label="Told" tone="green" />
  if (message.state === 'done') return message.onlyTest ? <Badge label="Test, not sent" tone="gray" /> : <Badge label="Sent" tone="green" />
  return message.state === 'dropped' ? <Badge label="Too late, not sent" tone="gray" /> : <Badge label="Waiting" tone="yellow" />
}

export function PartBadge({ step }: { step: PartStep }) {
  return <Badge {...partSteps[step]} pulse={moving.has(step)} />
}
