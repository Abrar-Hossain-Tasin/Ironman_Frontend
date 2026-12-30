import { cashOnItsWay } from '@/lib/cash-place'
import { orderState, orderStatuses, partSteps, stopStates, type Tone } from '@/lib/orders'
import { cn } from '@/lib/utils'
import type { MessageResponse, OrderResponse, OrderStatus, PartStep, PaymentResponse, StopState } from '@/types'

const tones: Record<Tone, { text: string; dot: string }> = {
  gray: { text: 'bg-page text-muted', dot: 'bg-edge' },
  navy: { text: 'bg-[#ebeaf5] text-ironman-navy', dot: 'bg-ironman-navy' },
  blue: { text: 'bg-blue-50 text-blue-800', dot: 'bg-blue-600' },
  cyan: { text: 'bg-cyan-50 text-cyan-900', dot: 'bg-cyan-600' },
  purple: { text: 'bg-purple-50 text-purple-800', dot: 'bg-purple-600' },
  orange: { text: 'bg-orange-50 text-orange-900', dot: 'bg-orange-500' },
  yellow: { text: 'bg-warn-soft text-warn', dot: 'bg-yellow-500' },
  green: { text: 'bg-good-soft text-good', dot: 'bg-green-600' },
  red: { text: 'bg-bad-soft text-bad', dot: 'bg-alarm' }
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

/** The same for a whole order. One that was cancelled after the pickup says so, wherever it is now. */
export function OrderBadge({ order }: { order: Pick<OrderResponse, 'status' | 'stopped' | 'pickup' | 'delivery'> }) {
  const state = orderState(order)
  return state === orderStatuses[order.status] ? <StatusBadge status={order.status} /> : <Badge {...state} />
}

export function StopBadge({ state }: { state: StopState }) {
  return <Badge {...stopStates[state]} pulse={moving.has(state)} />
}

const paymentStates: Record<PaymentResponse['state'], { label: string; tone: Tone }> = {
  received: { label: 'Money received', tone: 'green' },
  to_check: { label: 'Not verified yet', tone: 'yellow' },
  not_found: { label: 'Not found', tone: 'red' },
  struck_out: { label: 'Struck out', tone: 'gray' }
}

/** Green only when the shop really has it. Cash can still be with the delivery man. */
export function paymentState(payment: Pick<PaymentResponse, 'state' | 'cashIsWith'>): { label: string; tone: Tone } {
  const onItsWay = cashOnItsWay(payment)
  return onItsWay ? { label: onItsWay, tone: 'yellow' } : paymentStates[payment.state]
}

export function PaymentBadge({ payment }: { payment: Pick<PaymentResponse, 'state' | 'cashIsWith'> }) {
  return <Badge {...paymentState(payment)} className="sm:whitespace-nowrap" />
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
