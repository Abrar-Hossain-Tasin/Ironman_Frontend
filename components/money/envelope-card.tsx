import { Badge } from '@/components/ui/status-badge'
import { clockText, dayOf, momentText } from '@/lib/days'
import { differenceText } from '@/lib/money'
import { cn, formatBdt } from '@/lib/utils'
import type { EnvelopeResponse } from '@/types/money'

/** One envelope: what should be in it, what was counted, and who counted. The same for the delivery man and the office. */
export function EnvelopeCard({ envelope, title, children }: { envelope: EnvelopeResponse; title: string; children?: React.ReactNode }) {
  const { counted, difference, explanation } = envelope
  return (
    <li className={cn('well p-4', envelope.red && 'border-2 border-ironman-red')} aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">{title}</p>
        <Badge label={difference && !envelope.red ? `${differenceText(envelope)}, ${explanation ? 'explained' : 'known from before'}` : differenceText(envelope)} tone={envelope.red ? 'red' : counted === null ? 'yellow' : 'green'} />
      </div>
      <dl className="mt-2 grid grid-cols-3 gap-2 text-sm text-muted">
        <Number label="Should be in it" amount={envelope.expected} />
        <Number label="Written on it" amount={envelope.amount} />
        <Number label="Counted" amount={counted} />
      </dl>
      <p className="mt-2 text-sm text-muted">
        Closed {momentText(envelope.closedAt)}, {envelope.handedTo === 'box' ? 'put into the box' : 'given to the accounts admin'}.
        {counted !== null && envelope.countedAt ? ` Counted by ${envelope.countedBy}, ${dayOf(envelope.countedAt) === dayOf(envelope.closedAt) ? clockText(envelope.countedAt) : momentText(envelope.countedAt)}.` : ''}
        {envelope.before > 0 ? ` ${formatBdt(envelope.before)} of it were open from before.` : envelope.before < 0 ? ` There were ${formatBdt(-envelope.before)} too much before.` : ''}
      </p>
      {envelope.note ? <p className="mt-1 text-sm text-muted">“{envelope.note}”</p> : null}
      {envelope.answer ? (
        <p className="mt-1 text-sm text-muted">
          {envelope.man} says: “{envelope.answer}”
        </p>
      ) : null}
      {explanation ? (
        <p className="mt-1 text-sm font-bold">
          Explained: “{explanation}” ({envelope.explainedBy})
        </p>
      ) : null}
      {children}
    </li>
  )
}

function Number({ label, amount }: { label: string; amount: number | null }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className="heading">{amount === null ? '–' : formatBdt(amount)}</dd>
    </div>
  )
}
