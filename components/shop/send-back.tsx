'use client'

import { useState, type FormEvent } from 'react'
import { Choice } from '@/components/ui/choice'
import { Dialog, ReasonField } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { pieceName, together } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import type { ShopOrder } from '@/types'

const REASONS = {
  ironing: ['A crease', 'A scorch mark', 'Hanger, not folded', 'Folded, not on a hanger'],
  cleaning: ['A stain is still there', 'A new stain', 'It smells']
}

type SendBackProps = {
  order: ShopOrder
  /** Already chosen. Otherwise it is asked. */
  pieceId?: string
  onDone: () => Promise<void> | void
  onClose: () => void
}

/** One piece is not good yet. It goes back alone with the reason, and the ironer's pay depends on one question. */
export function SendBack({ order, pieceId, onDone, onClose }: SendBackProps) {
  const all = order.parts
    .filter((part) => part.step === 'final_check' || part.step === 'ready')
    .flatMap((part) => part.lines.flatMap((line) => (pieceId ? line.pieces : together(line)).filter((piece) => piece.mark !== 'refused').map((piece, index) => ({ piece, line, name: `${pieceName(piece, index)}, ${line.clothing}` }))))
  const [chosen, setChosen] = useState(pieceId ?? (all.length === 1 ? all[0].piece.id : ''))
  const [to, setTo] = useState<'ironing' | 'cleaning' | null>(null)
  const [reason, setReason] = useState('')
  const [fault, setFault] = useState<'yes' | 'no' | null>(null)
  const { busy, run } = useAction()
  const one = all.find(({ piece }) => piece.id === chosen)
  const ironer = one?.piece.ironer ?? null

  /** Another piece can have another ironer, or none. What was said about the first one does not count for it. */
  function choose(id: string) {
    if (id === chosen) return
    setChosen(id)
    if (all.find(({ piece }) => piece.id === id)?.piece.ironerId === one?.piece.ironerId) return
    setTo(null)
    setReason('')
    setFault(null)
  }

  function save(event: FormEvent) {
    event.preventDefault()
    void run(
      async () => {
        try {
          await apiFetch(`/shop/pieces/${chosen}/send-back`, { method: 'POST', body: { to, reason: reason.trim(), ironerAtFault: ironer ? fault === 'yes' : null } })
          onClose()
        } finally {
          await onDone()
        }
      },
      to === 'ironing' && ironer ? `${ironer} has it on the list now` : 'It is with the single pieces now'
    )
  }

  return (
    <Dialog title={one && pieceId ? `Send back: ${one.name}` : 'Send one piece back'} save={busy ? 'Saving…' : 'Send it back'} busy={busy || !one || !to || !reason.trim() || (Boolean(ironer) && !fault)} onSubmit={save} onClose={onClose}>
      {pieceId ? null : <Choice label="Which one?" options={all.map(({ piece, name }) => [piece.id, name])} chosen={[chosen]} onChoose={choose} />}
      {!pieceId && all.some(({ piece }) => piece.packed) ? <p className="text-sm text-muted">The tags are off already. Any piece of the same kind is right, it gets a new tag.</p> : null}
      {/* Whether it can go back to the ironing depends on the piece */}
      {one ? (
        <Choice
          label="Where to?"
          options={[...(ironer ? ([['ironing', 'Ironing']] as ['ironing', string][]) : []), ['cleaning', 'Cleaning']]}
          chosen={to ? [to] : []}
          onChoose={(next) => {
            setTo(next)
            setReason('')
          }}
        />
      ) : null}
      {to ? <ReasonField label="What is wrong?" value={reason} onChange={setReason} often={REASONS[to]} /> : null}
      {ironer && to ? (
        <>
          <Choice label={`Was it ${ironer}'s fault?`} options={[['yes', 'Yes'], ['no', 'No']]} chosen={fault ? [fault] : []} onChoose={setFault} />
          <p className="text-sm text-muted">If yes, this ironing is not paid, only the next one. If no, it is paid.</p>
        </>
      ) : null}
    </Dialog>
  )
}
