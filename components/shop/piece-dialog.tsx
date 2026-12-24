'use client'

import { useState, type FormEvent } from 'react'
import { FinishPicture } from '@/components/orders/finish-picture'
import { PhotoRow } from '@/components/photos/photo-row'
import { TakePhoto } from '@/components/shop/take-photo'
import { Choice } from '@/components/ui/choice'
import { Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { deadlineText } from '@/lib/days'
import { asideText, careNames, isAside, isBeforeWork, markNames, pieceName, signsOf } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import type { Care, ConditionMark, ShopOrder, ShopPiece } from '@/types'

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
  const [form, setForm] = useState<Form | null>(null)
  const part = now.parts.find((one) => one.lines.some((line) => line.pieces.some((piece) => piece.id === pieceId)))
  const line = part?.lines.find((one) => one.pieces.some((piece) => piece.id === pieceId))
  if (!part || !line) return null
  const index = line.pieces.findIndex((piece) => piece.id === pieceId)
  const piece = line.pieces[index]
  const before = isBeforeWork(piece, part.step)
  const name = `${pieceName(piece, index)}: ${line.clothing}`
  const canChange = part.step !== 'waiting' && !piece.packed && piece.mark !== 'missing' && piece.mark !== 'lost'

  function changed(next: ShopOrder) {
    setNow(next)
    setForm(null)
    onChanged()
  }

  return (
    <Modal title={name} onClose={onClose}>
      <div className="space-y-4">
        <div className="text-gray-700">
          <p>
            {now.orderNumber}, {line.service} <FinishPicture finish={line.finish} />
          </p>
          {line.notes ? <p>“{line.notes}”</p> : null}
          {place ? <p className="mt-2 text-lg font-bold text-ironman-navy">{place}</p> : null}
          {isAside(piece) || piece.mark === 'refused' ? <p className="mt-2 font-semibold text-yellow-800">This piece {asideText(piece)}.</p> : null}
        </div>
        <PieceSigns piece={piece} />
        <PhotoRow photos={piece.photos} of={name} />
        {piece.question ? <QuestionText piece={piece} /> : null}

        {canChange && (looksAtStains || !before) ? (
          <div className="flex flex-wrap gap-2">
            <TakePhoto pieceId={pieceId} name={name} isNeeded={piece.needsPhoto} onTaken={changed} />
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
        {piece.needsPhoto && canChange && looksAtStains ? <p className="text-sm font-semibold text-yellow-800">This piece needs a photo before the work. It proves how it came to us.</p> : null}

        {form === 'see' ? <SeeForm piece={piece} before={before} onSaved={changed} /> : null}
        {form === 'ask' ? <TextForm key="ask" path={`/shop/pieces/${pieceId}/question`} label="Your question. The customer answers yes or no" often={QUESTIONS} save="Send the question" done="The customer has the question now" hint="It goes out as an SMS too. The piece waits, the others go on. Without an answer until tomorrow night it is cleaned gently, and the stain can stay." onSaved={changed} /> : null}
        {form === 'refuse' ? <TextForm key="refuse" path={`/shop/pieces/${pieceId}/refuse`} label="Why? The customer reads it" often={REASONS} save="Send it back without work" done="The customer knows it, and does not pay for it" hint="The piece goes back untouched and costs nothing. This cannot be undone." onSaved={changed} /> : null}
        {form === 'tag' ? <TagForm pieceId={pieceId} onSaved={changed} /> : null}
      </div>
    </Modal>
  )
}

function FormButton({ name, form, onOpen, children }: { name: Form; form: Form | null; onOpen: (form: Form | null) => void; children: React.ReactNode }) {
  return (
    <button type="button" className={plainButton} aria-expanded={form === name} onClick={() => onOpen(form === name ? null : name)}>
      {children}
    </button>
  )
}

/** What was seen on a piece, and how the ironer has to treat it. */
export function PieceSigns({ piece, big = false }: { piece: ShopPiece; big?: boolean }) {
  const signs = signsOf(piece)
  if (!piece.care && signs.length === 0 && !piece.sentBack) return null
  return (
    <div className={big ? 'text-lg' : undefined}>
      {piece.care && piece.care !== 'normal' ? <p className="font-bold text-ironman-red">{careNames[piece.care]}</p> : null}
      {signs.length ? <p className="text-gray-700">{signs.join(', ')}</p> : null}
      {piece.sentBack ? (
        <p className="font-semibold text-yellow-800">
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
    <p className="rounded-lg bg-yellow-50 px-3 py-2 text-gray-700">
      “{piece.question.question}” <strong className="text-ironman-navy">{piece.question.answer ? answers[piece.question.answer] : `Waits for an answer until ${deadlineText(piece.question.dueAt)}.`}</strong>
    </p>
  )
}

function SeeForm({ piece, before, onSaved }: { piece: ShopPiece; before: boolean; onSaved: (order: ShopOrder) => void }) {
  const [marks, setMarks] = useState<ConditionMark[]>([])
  const [care, setCare] = useState<Care | null>(null)
  const [note, setNote] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => onSaved(await apiFetch<ShopOrder>(`/shop/pieces/${piece.id}/condition`, { method: 'POST', body: { marks, care, note: note.trim() || null } })), before ? 'Saved' : 'Saved. The office knows it now')
  }

  return (
    <form onSubmit={save} className="space-y-4 rounded-lg bg-ironman-navy-50 p-3">
      <Choice label={before ? 'What was there before the work?' : 'What have you found?'} options={Object.entries(markNames) as [ConditionMark, string][]} chosen={marks} onChoose={(mark) => setMarks(marks.includes(mark) ? marks.filter((one) => one !== mark) : [...marks, mark])} />
      <Choice label="For the ironer" options={(Object.entries(careNames) as [Care, string][]).filter(([one]) => one !== 'normal' || piece.care)} chosen={care ? [care] : []} onChoose={(one) => setCare(care === one ? null : one)} />
      <Field label="In words, if you want">
        <input className={inputStyle} value={note} maxLength={300} placeholder="Left sleeve" onChange={(event) => setNote(event.target.value)} />
      </Field>
      <button type="submit" className={mainButton} disabled={busy || (marks.length === 0 && !care && !note.trim())}>
        Save
      </button>
    </form>
  )
}

type TextFormProps = { path: string; label: string; often: string[]; save: string; done: string; hint: string; onSaved: (order: ShopOrder) => void }

function TextForm({ path, label, often, save, done, hint, onSaved }: TextFormProps) {
  const [text, setText] = useState('')
  const { busy, run } = useAction()
  return (
    <form
      className="space-y-3 rounded-lg bg-ironman-navy-50 p-3"
      onSubmit={(event) => {
        event.preventDefault()
        void run(async () => onSaved(await apiFetch<ShopOrder>(path, { method: 'POST', body: { text: text.trim() } })), done)
      }}
    >
      <ReasonField label={label} value={text} onChange={setText} often={often} />
      <p className="text-sm text-gray-700">{hint}</p>
      <button type="submit" className={mainButton} disabled={busy || !text.trim()}>
        {save}
      </button>
    </form>
  )
}

function TagForm({ pieceId, onSaved }: { pieceId: string; onSaved: (order: ShopOrder) => void }) {
  const [number, setNumber] = useState('')
  const { busy, run } = useAction()
  return (
    <form
      className="space-y-3 rounded-lg bg-ironman-navy-50 p-3"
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
