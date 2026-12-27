import { Badge } from '@/components/ui/status-badge'
import { clockText, dayOf, momentText } from '@/lib/days'
import { differenceText } from '@/lib/money'
import { cn, formatBdt } from '@/lib/utils'
import type { EnvelopeResponse } from '@/types/money'

/** One envelope: what should be in it, what was counted, and who counted. The same for the delivery man and the office. */
export function EnvelopeCard({ envelope, title, children }: { envelope: EnvelopeResponse; title: string; children?: React.ReactNode }) {
  const { counted, difference, explanation } = envelope
  return (
    <li className={cn('well p-4', envelope.red && 'border-2 border-alarm')} aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">{title}</p>
        <Badge label={difference && !envelope.red ? `${differenceText(envelope)}, ${explanation ? 'explained' : 'known from before'}` : differenceText(envelope)} tone={envelope.red ? 'red' : counted === null ? 'yellow' : 'green'} />
      </div>
      <dl className="mt-2 grid grid-cols-3 gap-2 text-sm text-muted">
        <Number label="Should be in it" amount={envelope.expected} />
        <Number label="Written on it" amount={envelope.amount} />
        <Number label="Counted" amount={counted} />
      </dl>
      {/* Each its own sentence, so each has its own words in Bangla */}
      <div className="mt-2 text-sm text-muted">
        <p>{envelope.handedTo === 'box' ? `Closed and put into the box on ${momentText(envelope.closedAt)}.` : `Closed and given to the accounts admin on ${momentText(envelope.closedAt)}.`}</p>
        {counted !== null && envelope.countedAt ? (
          <p>
            {dayOf(envelope.countedAt) === dayOf(envelope.closedAt)
              ? `Counted by ${envelope.countedBy} at ${clockText(envelope.countedAt)}.`
              : `Counted by ${envelope.countedBy} on ${momentText(envelope.countedAt)}.`}
          </p>
        ) : null}
        {envelope.corrected ? (
          <p className="font-bold">
            <span>{`Corrected by ${envelope.corrected.by}, ${momentText(envelope.corrected.at)}. First it was ${formatBdt(envelope.corrected.first)}.`}</span> <span>“{envelope.corrected.reason}”</span>
          </p>
        ) : null}
        {envelope.before > 0 ? <p>{formatBdt(envelope.before)} of it were open from before.</p> : null}
        {envelope.before < 0 ? <p>There were {formatBdt(-envelope.before)} too much before.</p> : null}
      </div>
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
