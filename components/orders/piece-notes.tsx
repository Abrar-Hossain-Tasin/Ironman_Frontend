'use client'

import { TellFinding } from '@/components/orders/tell-finding'
import { PhotoRow } from '@/components/photos/photo-row'
import { mainButton, plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { deadlineText, momentText } from '@/lib/days'
import { markNames } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import { localPhone } from '@/lib/utils'
import type { OrderResponse, PieceNote } from '@/types'

type PieceNotesProps = {
  order: OrderResponse
  forOffice?: boolean
  /** Without it nobody answers here. */
  onChanged?: (order: OrderResponse) => void
}

/** Photos from before the work, stains and questions. A question that waits for an answer stands first. */
export function PieceNotes({ order, forOffice = false, onChanged }: PieceNotesProps) {
  const { busy, run } = useAction()
  const isOpen = (note: PieceNote) => Boolean(note.question && !note.question.answer)
  // What was not begun when the customer cancelled stands in the box of the cancelling already
  const isCancelled = Boolean(order.stopped?.agreedAt)
  const says = (note: PieceNote) => !isCancelled || note.photos.length + note.marks.length + note.notes.length + note.foundInWork.length + note.told.length > 0 || note.question
  const notes = order.pieceNotes.filter(says).sort((one, other) => Number(isOpen(other)) - Number(isOpen(one)))
  const canSplit = order.canComeInTwo && onChanged
  if (notes.length === 0 && !canSplit) return null

  function answer(note: PieceNote, yes: boolean) {
    void run(async () => onChanged?.(await apiFetch<OrderResponse>(`/orders/${order.id}/questions/${note.question?.id}/answer`, { method: 'POST', body: { yes } })), forOffice ? 'Saved. The shop knows it now' : 'Thank you. The shop knows it now')
  }

  return (
    <div className="mt-4 space-y-3">
      <ul className="space-y-3">
        {notes.map((note) => (
          <li key={note.id} className={`rounded-lg border p-3 text-sm text-gray-700 ${isOpen(note) ? 'border-yellow-400 bg-yellow-50' : 'border-ironman-navy-100'}`}>
            <p>
              <strong className="text-ironman-navy">{note.clothing}</strong>, {note.service}
              {forOffice && note.tag ? `, tag ${note.tag}` : ''}
              {note.later ? <strong className="text-yellow-800">. Comes later, without a charge</strong> : ''}
            </p>
            {note.marks.length || note.notes.length ? (
              <p className="mt-1">Seen before the work: {[...note.marks.filter((mark) => mark !== 'other').map((mark) => markNames[mark].toLowerCase()), ...note.notes.map((text) => `“${text}”`)].join(', ')}</p>
            ) : null}
            {note.care === 'low_heat' || note.care === 'no_iron' ? <p className="mt-1">{note.care === 'no_iron' ? 'We do not iron it.' : 'We iron it with low heat.'}</p> : null}
            {note.foundInWork.map((text) => (
              <p key={text} className="mt-1 font-semibold text-ironman-red">
                Found during the work: {text}.
              </p>
            ))}
            {note.told.map((told) => (
              <p key={told.at} className="mt-1 font-semibold text-ironman-navy">
                {!told.customerTold ? 'Nothing to tell the customer' : forOffice ? 'The customer was told' : 'Found during the work'}: “{told.words}” {momentText(told.at)}
                {told.by ? `, ${told.by}` : ''}
              </p>
            ))}
            {note.toTell ? <TellFinding note={note} phone={order.customer.phone} onTold={onChanged} /> : null}
            {note.refused && !isCancelled ? <p className="mt-1 font-semibold text-ironman-navy">We cannot do this piece: {note.refused}. It comes back untouched and costs nothing.</p> : null}
            {note.question ? (
              <div className="mt-2">
                <p className="text-base font-bold text-ironman-navy">{note.question.question}</p>
                {note.question.answer ? (
                  <p>
                    {note.question.answer === 'yes' ? 'Yes, we try it.' : note.question.answer === 'no' ? 'No. We clean it gently, and the stain stays.' : 'There was no answer, so we clean it gently. The stain can stay.'}
                    {note.question.answeredAt ? ` ${momentText(note.question.answeredAt)}` : ''}
                  </p>
                ) : (
                  <>
                    <p className="mt-1">
                      {forOffice ? `The customer was asked. For an answer on the phone, call ${localPhone(order.customer.phone)}.` : 'This piece waits for you, the others go on.'} Without an answer until {deadlineText(note.question.dueAt)} we clean it gently, and the stain can stay.
                    </p>
                    {onChanged ? (
                      <div className="mt-2 flex gap-2">
                        <button type="button" className={mainButton} disabled={busy} aria-label={`Yes: ${note.clothing}`} onClick={() => answer(note, true)}>
                          Yes, try it
                        </button>
                        <button type="button" className={plainButton} disabled={busy} aria-label={`No: ${note.clothing}`} onClick={() => answer(note, false)}>
                          No, clean it gently
                        </button>
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            ) : null}
            {note.photos.length ? (
              <div className="mt-2">
                <PhotoRow photos={note.photos} of={note.clothing} />
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {canSplit ? (
        <div className="rounded-lg bg-ironman-navy-50 p-3 text-sm text-gray-700">
          <p>{forOffice ? 'Some pieces are finished, and others hold the order up.' : 'Some of your pieces take longer.'} The finished ones can come at the planned time, and the others follow. The second trip is free, and at the door you pay only for what comes.</p>
          <button type="button" className={`${plainButton} mt-2`} disabled={busy} onClick={() => void run(async () => onChanged(await apiFetch<OrderResponse>(`/orders/${order.id}/rest-later`, { method: 'POST' })), 'The finished pieces come first')}>
            Bring the finished pieces first
          </button>
        </div>
      ) : null}
    </div>
  )
}
