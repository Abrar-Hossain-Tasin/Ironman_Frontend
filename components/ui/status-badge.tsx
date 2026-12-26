import { orderStatuses, partSteps, stopStates, type Tone } from '@/lib/orders'
import { cn } from '@/lib/utils'
import type { MessageResponse, OrderStatus, PartStep, PaymentResponse, StopState } from '@/types'

const tones: Record<Tone, { text: string; dot: string }> = {
  gray: { text: 'text-muted', dot: 'bg-soft-edge' },
  navy: { text: 'text-ironman-navy', dot: 'bg-ironman-navy' },
  blue: { text: 'text-blue-800', dot: 'bg-blue-600' },
  cyan: { text: 'text-cyan-900', dot: 'bg-cyan-600' },
  purple: { text: 'text-purple-800', dot: 'bg-purple-600' },
  orange: { text: 'text-orange-900', dot: 'bg-orange-500' },
  yellow: { text: 'text-warn', dot: 'bg-yellow-500' },
  green: { text: 'text-good', dot: 'bg-green-600' },
  red: { text: 'text-bad', dot: 'bg-ironman-red' }
}

/** Something moves at this moment. */
const moving = new Set<string>(['on_the_way_to_pickup', 'cleaning', 'ironing', 'out_for_delivery', 'on_the_way', 'arrived'])

export function Badge({ label, tone, pulse = false, className }: { label: string; tone: Tone; pulse?: boolean; className?: string }) {
  return (
    <span className={cn('pill', tones[tone].text, className)}>
      <span className="relative flex h-2 w-2 flex-shrink-0" aria-hidden>
        {pulse ? <span className={cn('absolute h-full w-full animate-ping rounded-full opacity-75', tones[tone].dot)} /> : null}
        <span className={cn('relative h-2 w-2 rounded-full', tones[tone].dot)} />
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
  to_check: { label: 'Not verified yet', tone: 'yellow' },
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
