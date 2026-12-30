'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { FinishPicture } from '@/components/orders/finish-picture'
import { PhotoRow } from '@/components/photos/photo-row'
import { TakePhoto } from '@/components/shop/take-photo'
import { Choice } from '@/components/ui/choice'
import { Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { apiFetch } from '@/lib/api'
import { useAuthStore, useRight } from '@/lib/auth-store'
import { clockText, deadlineText, momentText } from '@/lib/days'
import { asideText, careNames, isAside, isBeforeWork, pieceName, signsOf } from '@/lib/pieces'
import { markName, marksToChoose } from '@/lib/shop'
import { useAction } from '@/lib/use-action'
import type { UnsentWords } from '@/lib/unsent'
import { useUnsent } from '@/lib/use-unsent'
import type { Care, ShopLine, ShopOrder, ShopPart, ShopPiece } from '@/types'

const QUESTIONS = ['The stain is old. A stronger cleaner can harm the cloth. Shall we try it?', 'The colour can run in the wash. Shall we wash it?', 'The cloth is weak and can tear. Shall we go on?']
const REASONS = ['The cloth is too old', 'The work would damage it', 'We do not clean this material']

type Form = 'see' | 'ask' | 'refuse' | 'tag'
type PieceDialogProps = {
  order: ShopOrder
  pieceId: string
  /** For a piece that somebody has found lying around. */
  place?: string
  onChanged: () => void
  onClose: () => void
}

/** Everything about one piece, and what this person may do with it. */
export function PieceDialog({ order, pieceId, place, onChanged, onClose }: PieceDialogProps) {
  const looksAtStains = useRight('CONDITION')
  const leads = useRight('LEAD_SHOP')
  const [now, setNow] = useState(order)
  const part = now.parts.find((one) => one.lines.some((line) => line.pieces.some((piece) => piece.id === pieceId)))
  const line = part?.lines.find((one) => one.pieces.some((piece) => piece.id === pieceId))
  if (!part || !line) return null
  return <OpenPiece {...{ now, part, line, pieceId, place, looksAtStains, leads, onClose }} onNow={(next) => (setNow(next), onChanged())} />
}

type OpenPieceProps = Pick<PieceDialogProps, 'pieceId' | 'place' | 'onClose'> & { now: ShopOrder; part: ShopPart; line: ShopLine; looksAtStains: boolean; leads: boolean; onNow: (next: ShopOrder) => void }

function OpenPiece({ now, part, line, pieceId, place, looksAtStains, leads, onNow, onClose }: OpenPieceProps) {
  const packs = useRight('PACK')
  const index = line.pieces.findIndex((piece) => piece.id === pieceId)
  const piece = line.pieces[index]
  const before = isBeforeWork(piece, part.step)
  const name = `${pieceName(piece, index)}: ${line.clothing}`
  const { kept, keep } = useUnsent(pieceId, `${name}, ${now.orderNumber}`, now)
  // What is not sent yet is open again at once
  /** From the last time. What is being chosen just now needs no warning */
  const [wasKept] = useState(Boolean(kept))
  const [form, setForm] = useState<Form | null>(kept?.see ? 'see' : kept?.ask ? 'ask' : kept?.refuse ? 'refuse' : null)
  // The customer reads the words and wants to see what is meant
  const hasPhoto = piece.photos.length > 0
  const canChange = part.step !== 'waiting' && !piece.packed && piece.mark !== 'missing' && piece.mark !== 'lost'

  /** @param sent what is not needed on this device any more */
  function changed(next: ShopOrder, sent?: UnsentWords) {
    if (sent) keep(sent)
    onNow(next)
    setForm(null)
  }

  return (
    <Modal title={name} keepsTyped={form !== 'tag'} onClose={onClose}>
      <div className="space-y-4">
        <div>
          <p>
            {now.orderNumber}, {line.service} <FinishPicture finish={line.finish} />
          </p>
          {line.notes ? <p className="typed">“{line.notes}”</p> : null}
          {place ? <p className="mt-2 heading">{place}</p> : null}
          {isAside(piece) || piece.mark === 'refused' ? <p className="mt-2 font-bold text-warn">This piece {asideText(piece)}.</p> : null}
        </div>
        <PieceSigns piece={piece} />
        <SeenBy piece={piece} />
        {piece.mark === 'missing' || piece.mark === 'lost' ? <p className="note-bad font-bold">{leads || packs ? 'Nobody has found it yet. When it turns up, tap “I have found it” in the list of the missing pieces at the final check.' : 'Nobody has found it yet. When you find it, give it to the packer or the shift lead.'}</p> : null}
        <PhotoRow photos={piece.photos} of={name} />
        {piece.question ? <QuestionText piece={piece} /> : null}

        {canChange && (looksAtStains || !before) ? (
          <div className="flex flex-wrap gap-3">
            <TakePhoto pieceId={pieceId} name={name} isNeeded={piece.needsPhoto || (!hasPhoto && (form === 'ask' || form === 'refuse'))} unsent={kept?.photo} onUnsent={(photo) => keep({ photo })} onTaken={onNow} />
            <FormButton name="see" form={form} onOpen={setForm}>
              What do you see?
            </FormButton>
            {looksAtStains && before && !piece.mark ? (
              <FormButton name="ask" form={form} onOpen={setForm}>
                Ask the customer
              </FormButton>
            ) : null}
            {looksAtStains && before && !piece.tooMuch && piece.mark !== 'refused' ? (
              <FormButton name="refuse" form={form} onOpen={setForm}>
                We cannot do it
              </FormButton>
            ) : null}
            {leads && piece.tag ? (
              <FormButton name="tag" form={form} onOpen={setForm}>
                Another tag
              </FormButton>
            ) : null}
          </div>
        ) : null}
        {piece.needsPhoto && canChange && looksAtStains ? <p className="text-sm font-bold text-warn">This piece needs a photo before the work. It proves how it came to us.</p> : null}

        {kept && (wasKept || !form) ? <p role="status" className="note-warn font-bold">Not sent yet. It stays on this device until you send it.</p> : null}

        <Fresh piece={piece} onTakenBack={(next) => changed(next)} />

        {form === 'see' ? <SeeForm piece={piece} before={before} seen={kept?.see} onSee={(see) => keep({ see })} onSaved={(next) => changed(next, { see: undefined })} /> : null}
        {!hasPhoto && (form === 'ask' || form === 'refuse') ? <p role="status" className="note-warn font-bold">Please take a photo of this piece first. The customer sees it together with your words.</p> : null}
        {hasPhoto && form === 'ask' ? <TextForm key="ask" path={`/shop/pieces/${pieceId}/question`} label="Your question. The customer answers yes or no" often={QUESTIONS} save="Send the question" done="The customer has the question now" hint="It goes out as an SMS too. The piece waits, the others go on. Without an answer until tomorrow night it is cleaned gently, and the stain can stay." text={kept?.ask ?? ''} onText={(ask) => keep({ ask })} onSaved={(next) => changed(next, { ask: undefined })} /> : null}
        {hasPhoto && form === 'refuse' ? <TextForm key="refuse" ask={(reason) => <RefuseQuestion clothing={line.clothing} reason={reason} />} path={`/shop/pieces/${pieceId}/refuse`} label="Why? The customer reads it" often={REASONS} save="Send it back without work" done="The customer knows it, and does not pay for it" hint="The piece goes back untouched and costs nothing. This cannot be undone." text={kept?.refuse ?? ''} onText={(refuse) => keep({ refuse })} onSaved={(next) => changed(next, { refuse: undefined })} /> : null}
        {form === 'tag' ? <TagForm pieceId={pieceId} onSaved={(next) => changed(next)} /> : null}
      </div>
    </Modal>
  )
}

/** A mark or a photo on the wrong piece. Only the own ones, and only for a short time: later it is proof. */
function Fresh({ piece, onTakenBack }: { piece: ShopPiece; onTakenBack: (next: ShopOrder) => void }) {
  const me = useAuthStore((state) => state.user?.id)
  const { busy, run } = useAction()
  const own = piece.fresh.filter((one) => one.by === me)
  if (!own.length) return null
  return (
    <ul className="well lines px-4" aria-label="Just written down by you">
      {own.map((one) => {
        const what = one.photo ? 'Your photo' : [...one.marks.map(markName), one.care && one.care !== 'normal' ? careNames[one.care] : null, one.note].filter(Boolean).join(', ') || careNames.normal
        return (
          <li key={one.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <p className="min-w-0 flex-1 basis-40">
              <span className="block font-bold typed">{what}</span>
              <span className="block text-sm text-muted">Can be taken back until {clockText(one.until)}</span>
            </p>
            <button
              type="button"
              disabled={busy}
              className={plainButton}
              onClick={() => void run(async () => onTakenBack(await apiFetch<ShopOrder>(`/shop/pieces/${piece.id}/${one.photo ? 'photos' : 'condition'}/${one.id}/wrong`, { method: 'POST' })), 'Taken back')}
            >
              That was wrong
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function FormButton({ name, form, onOpen, children }: { name: Form; form: Form | null; onOpen: (form: Form | null) => void; children: React.ReactNode }) {
  return (
    <button type="button" className={plainButton} aria-expanded={form === name} onClick={() => onOpen(form === name ? null : name)}>
      {children}
    </button>
  )
}

/** Who has written it down and when, for a question about it. */
function SeenBy({ piece }: { piece: ShopPiece }) {
  if (!piece.seen.length) return null
  return (
    <ul className="text-sm text-muted" aria-label="Written down by">
      {piece.seen.map((one) => (
        <li key={one.at}>
          {[...one.marks.map(markName), one.care && one.care !== 'normal' ? careNames[one.care] : null].filter(Boolean).map((word) => (
            <span key={word}>{word}, </span>
          ))}
          {one.note ? <span className="typed">“{one.note}”, </span> : null}
          <span>{`${one.by}, ${momentText(one.at)}`}</span>
        </li>
      ))}
    </ul>
  )
}

/** What was seen on a piece, and how the ironer has to treat it. */
export function PieceSigns({ piece, big = false }: { piece: ShopPiece; big?: boolean }) {
  const signs = signsOf(piece)
  if (!piece.care && signs.length === 0 && !piece.sentBack) return null
  return (
    <div className={big ? 'text-lg' : undefined}>
      {piece.care && piece.care !== 'normal' ? <p className="font-bold text-bad">{careNames[piece.care]}</p> : null}
      {signs.length ? <p>{signs.join(', ')}</p> : null}
      {piece.sentBack ? (
        <p className="font-bold text-warn">
          Came back: “{piece.sentBack.reason}”, {piece.sentBack.by}
        </p>
      ) : null}
    </div>
  )
}

const answers = { yes: 'The customer says yes.', no: 'The customer says no: clean it gently, the stain stays.', no_answer: 'No answer: clean it gently, the stain can stay.' }

export function QuestionText({ piece }: { piece: ShopPiece }) {
  if (!piece.question) return null
  return (
    <p className="note-warn">
      “{piece.question.question}” <strong>{piece.question.answer ? answers[piece.question.answer] : `Waits for an answer until ${deadlineText(piece.question.dueAt)}.`}</strong>
    </p>
  )
}

type Seen = NonNullable<UnsentWords['see']>
type SeeFormProps = { piece: ShopPiece; before: boolean; seen: Seen | undefined; onSee: (seen: Seen) => void; onSaved: (order: ShopOrder) => void }

function SeeForm({ piece, before, seen = { marks: [], care: null, note: '' }, onSee, onSaved }: SeeFormProps) {
  const { marks, care, note } = seen
  /** The customer would read "Recorded before the work:" and nothing behind it */
  const isOther = marks.includes('other')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => onSaved(await apiFetch<ShopOrder>(`/shop/pieces/${piece.id}/condition`, { method: 'POST', body: { marks, care, note: note.trim() || null } })), before ? 'Saved' : 'Saved. The office knows it now')
  }

  return (
    <form onSubmit={save} className="space-y-4 border-t border-line pt-4">
      <Choice label={before ? 'What was there before the work?' : 'What have you found?'} options={marksToChoose()} chosen={marks} onChoose={(mark) => onSee({ ...seen, marks: marks.includes(mark) ? marks.filter((one) => one !== mark) : [...marks, mark] })} />
      <Choice label="For the ironer" options={(Object.entries(careNames) as [Care, string][]).filter(([one]) => one !== 'normal' || piece.care)} chosen={care ? [care] : []} onChoose={(one) => onSee({ ...seen, care: care === one ? null : one })} />
      <Field label={isOther ? 'What is it? In a few words' : 'In words, if you want. For example: left sleeve'}>
        <input className={inputStyle} value={note} maxLength={300} required={isOther} onChange={(event) => onSee({ ...seen, note: event.target.value })} />
      </Field>
      <p className="text-sm font-bold">{before ? 'The customer will read this and see it with the order.' : 'The office reads this first and talks to the customer.'}</p>
      <button type="submit" className={mainButton} disabled={busy || (marks.length === 0 && !care && !note.trim())}>
        Save
      </button>
    </form>
  )
}

/** What the customer is going to read, before it goes out. */
function RefuseQuestion({ clothing, reason }: { clothing: string; reason: string }) {
  return (
    <div role="alert" className="note-warn space-y-2">
      <p>
        The customer reads now: <strong>“{clothing}: {reason}”</strong>
      </p>
      <p>The piece goes back without work, and the total gets smaller. This cannot be undone.</p>
    </div>
  )
}

type TextFormProps = {
  path: string
  label: string
  often: string[]
  save: string
  done: string
  hint: string
  /** What stands there before the second tap, for something that cannot be undone. */
  ask?: (text: string) => ReactNode
  text: string
  onText: (text: string) => void
  onSaved: (order: ShopOrder) => void
}

function TextForm({ path, label, often, save, done, hint, ask, text, onText, onSaved }: TextFormProps) {
  const [isAsked, setIsAsked] = useState(false)
  const { busy, run } = useAction()
  return (
    <form
      className="space-y-4 border-t border-line pt-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (ask && !isAsked) setIsAsked(true)
        else void run(async () => onSaved(await apiFetch<ShopOrder>(path, { method: 'POST', body: { text: text.trim() } })), done)
      }}
    >
      <ReasonField
        long
        label={label}
        value={text}
        onChange={(next) => {
          onText(next)
          setIsAsked(false)
        }}
        often={often}
      />
      {ask && isAsked ? ask(text.trim()) : <p className="text-sm text-muted">{hint}</p>}
      <div className="flex flex-wrap gap-3">
        {ask && isAsked ? (
          <button type="button" className={plainButton} onClick={() => setIsAsked(false)}>
            Not yet
          </button>
        ) : null}
        <button type="submit" className={mainButton} disabled={busy || !text.trim()}>
          {ask && !isAsked ? 'Next' : save}
        </button>
      </div>
    </form>
  )
}

function TagForm({ pieceId, onSaved }: { pieceId: string; onSaved: (order: ShopOrder) => void }) {
  const [number, setNumber] = useState('')
  const { busy, run } = useAction()
  return (
    <form
      className="space-y-4 border-t border-line pt-4"
      onSubmit={(event) => {
        event.preventDefault()
        void run(async () => onSaved(await apiFetch<ShopOrder>(`/shop/pieces/${pieceId}/tag`, { method: 'PUT', body: { number: Number(number) } })), 'Saved')
      }}
    >
      <Field label="The number on the new tag">
        <input className={`${inputStyle} text-lg`} type="number" inputMode="numeric" min={1} max={99999} value={number} onChange={(event) => setNumber(event.target.value)} required />
      </Field>
      <button type="submit" className={mainButton} disabled={busy || !number}>
        Save
      </button>
    </form>
  )
}
