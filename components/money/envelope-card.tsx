import { Badge } from '@/components/ui/status-badge'
import { clockText, dayOf, momentText } from '@/lib/days'
import { differenceText } from '@/lib/money'
import { formatBdt } from '@/lib/utils'
import type { EnvelopeResponse } from '@/types/money'

/** One envelope: what should be in it, what was counted, and who counted. The same for the delivery man and the office. */
export function EnvelopeCard({ envelope, title, children }: { envelope: EnvelopeResponse; title: string; children?: React.ReactNode }) {
  const { counted, difference, explanation } = envelope
  return (
    <li className={`rounded-lg border bg-white p-4 ${envelope.red ? 'border-2 border-ironman-red' : 'border-ironman-navy-100'}`} aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold text-ironman-navy">{title}</p>
        <Badge label={difference && !envelope.red ? `${differenceText(envelope)}, ${explanation ? 'explained' : 'known from before'}` : differenceText(envelope)} tone={envelope.red ? 'red' : counted === null ? 'yellow' : 'green'} />
      </div>
      <dl className="mt-2 grid grid-cols-3 gap-2 text-sm text-gray-700">
        <Number label="Should be in it" amount={envelope.expected} />
        <Number label="Written on it" amount={envelope.amount} />
        <Number label="Counted" amount={counted} />
      </dl>
      <p className="mt-2 text-sm text-gray-700">
        Closed {momentText(envelope.closedAt)}, {envelope.handedTo === 'box' ? 'put into the box' : 'given to the accounts admin'}.
        {counted !== null && envelope.countedAt ? ` Counted by ${envelope.countedBy}, ${dayOf(envelope.countedAt) === dayOf(envelope.closedAt) ? clockText(envelope.countedAt) : momentText(envelope.countedAt)}.` : ''}
        {envelope.before > 0 ? ` ${formatBdt(envelope.before)} of it were open from before.` : envelope.before < 0 ? ` There were ${formatBdt(-envelope.before)} too much before.` : ''}
      </p>
      {envelope.note ? <p className="mt-1 text-sm text-gray-700">“{envelope.note}”</p> : null}
      {envelope.answer ? (
        <p className="mt-1 text-sm text-gray-700">
          {envelope.man} says: “{envelope.answer}”
        </p>
      ) : null}
      {explanation ? (
        <p className="mt-1 text-sm font-semibold text-ironman-navy">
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
      <dd className="text-lg font-bold text-ironman-navy">{amount === null ? '–' : formatBdt(amount)}</dd>
    </div>
  )
}
