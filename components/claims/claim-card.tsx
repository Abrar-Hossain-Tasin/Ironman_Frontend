'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { AskWorker } from '@/components/claims/ask-worker'
import { PhotoRow } from '@/components/photos/photo-row'
import { Choice } from '@/components/ui/choice'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { ageText, issueNames, solutionNames } from '@/lib/claims'
import { momentText } from '@/lib/days'
import { amountInput } from '@/lib/money'
import { markNames } from '@/lib/pieces'
import { isApp } from '@/lib/phone'
import { useAction } from '@/lib/use-action'
import { formatBdt, localPhone } from '@/lib/utils'
import type { ClaimSolution, IssueResponse } from '@/types/claims'

const card = 'rounded-lg border bg-white p-5 shadow-soft'

/** One report with everything that is needed to decide it: photos from before, who had it, the limit and the proposal. */
export function ClaimCard({ issue, onChanged }: { issue: IssueResponse; onChanged: () => void }) {
  const decides = useRight('DECIDE')
  const [open, setOpen] = useState<'answer' | 'withdraw' | 'cut' | null>(null)
  const [isLate, setIsLate] = useState(() => new Date(issue.answerDueAt).getTime() < Date.now())
  const office = issue.office
  const isOpen = issue.status === 'open' || issue.status === 'in_review'
  const people = office ? [...new Map(office.pieces.flatMap((one) => one.people).map((person) => [person.id, person])).values()] : []
  const done = () => (setOpen(null), setIsLate(false), onChanged())

  return (
    <article className={`${card} ${isOpen && isLate ? 'border-ironman-red' : 'border-ironman-navy-100'}`} aria-label={`${issueNames[issue.type]}, ${issue.orderNumber}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-lg font-bold text-ironman-navy">
          {issue.reportedBy ? issueNames[issue.type] : 'Lost, nobody found it for 48 hours'}
          {issue.piece ? `: ${issue.piece}` : ''}
        </h2>
        <Badge label={isOpen ? (issue.status === 'open' ? 'Needs a proposal' : 'Needs the owner') : issue.withdrawn ? 'Taken back' : 'Answered'} tone={isOpen ? 'red' : 'gray'} />
      </div>
      <p className="text-gray-700">
        {isApp ? <strong>{issue.orderNumber}</strong> : <Link href={`/admin/orders/${issue.orderId}`} className="font-semibold text-ironman-red">{issue.orderNumber}</Link>}, {office?.customer}
        {office?.phone ? (
          <>
            ,{' '}
            <a href={`tel:${office.phone}`} className="font-semibold text-ironman-red">
              {localPhone(office.phone)}
            </a>
          </>
        ) : null}
      </p>
      {isOpen ? (
        <p className={`font-semibold ${isLate ? 'text-ironman-red' : 'text-ironman-navy'}`}>
          {isLate ? 'The answer is late. It was promised until' : 'Answer until'} {momentText(issue.answerDueAt)}
        </p>
      ) : null}
      {issue.reportedBy ? <p className="mt-2 text-gray-700">“{issue.description}”, {momentText(issue.createdAt)}</p> : null}
      {issue.photos.length ? (
        <div className="mt-2">
          <p className="text-sm font-semibold text-ironman-navy">From the customer</p>
          <PhotoRow photos={issue.photos} of={issue.piece ?? 'the report'} />
        </div>
      ) : null}

      {office && office.pieces.length ? (
        <div className="mt-3 space-y-2 rounded-lg bg-ironman-navy-50 p-3 text-sm text-gray-700">
          <p className="font-semibold text-ironman-navy">{office.pieces.length > 1 ? `What we know about the ${office.pieces.length} pieces of this line` : 'What we know about it'}</p>
          {office.pieces.map(({ note, lost, people: hands }, index) => (
            <div key={note.id} className={index ? 'border-t border-ironman-navy-100 pt-2' : undefined}>
              <p>
                {note.marks.length || note.notes.length ? `Seen before the work: ${[...note.marks.map((mark) => markNames[mark].toLowerCase()), ...note.notes.map((text) => `“${text}”`)].join(', ')}.` : 'Nothing was written down before the work.'}
                {note.photos.length ? '' : ' No photo from before.'}
                {lost ? ' It is lost.' : ''}
              </p>
              {note.foundInWork.map((text) => <p key={text}>Found during the work: {text}</p>)}
              {note.photos.length ? <div className="mt-1"><p className="font-semibold">Photo from before the work</p><PhotoRow photos={note.photos} of={note.clothing} /></div> : null}
              {hands.length ? <p>{hands.map((person) => `${person.name} ${person.what}`).join(', ')}.</p> : null}
            </div>
          ))}
        </div>
      ) : null}

      {issue.limit ? (
        <p className="mt-3 text-gray-700">
          At most <strong className="text-xl text-ironman-navy">{formatBdt(issue.limit)}</strong>
          {issue.work ? <> and the <strong className="text-ironman-navy">{formatBdt(issue.work)}</strong> for the work</> : null}.{' '}
          {issue.customerPrice === null ? <span className="font-semibold text-ironman-red">The customer has not said yet what it cost and how old it is.</span> : `The customer says: it did cost ${formatBdt(issue.customerPrice)}, ${ageText(issue.ageMonths ?? 0)} ago.`}
        </p>
      ) : null}

      {isOpen && office?.proposal ? (
        <div className="mt-3 rounded-lg border border-ironman-navy-100 p-3 text-gray-700">
          <p className="font-bold text-ironman-navy">
            {office.proposedBy} proposes: {solutionNames[office.proposal]}
            {office.proposedAmount ? `, ${formatBdt(office.proposedAmount)}` : ''}
          </p>
          <p>“{office.proposedAnswer}”</p>
        </div>
      ) : null}
      {!isOpen ? (
        <div className="mt-3 rounded-lg bg-ironman-navy-50 p-3 text-gray-700">
          <p className="font-bold text-ironman-navy">
            {solutionNames[issue.solution ?? 'nothing']}
            {issue.amount ? `, ${formatBdt(issue.amount)}${(issue.paid ?? 0) >= issue.amount ? ', paid' : issue.withdrawn ? '' : ', not paid yet'}` : ''}
          </p>
          <p>“{issue.answer}”</p>
          <p className="text-sm">
            {office?.answeredBy}
            {issue.answeredAt ? `, ${momentText(issue.answeredAt)}` : ''}
          </p>
          {issue.withdrawn ? <p className="font-semibold">Taken back: “{issue.withdrawn}”</p> : null}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {isOpen ? (
          <button type="button" className={mainButton} aria-label={`${decides ? 'Decide' : 'Propose an answer for'} ${issue.orderNumber}`} onClick={() => setOpen('answer')}>
            {decides ? 'Decide' : office?.proposal ? 'Change the proposal' : 'Propose an answer'}
          </button>
        ) : null}
        {decides && !isOpen && issue.solution === 'money' && !issue.withdrawn && !issue.paid ? (
          <button type="button" className={plainButton} onClick={() => setOpen('withdraw')}>
            Take it back, we found it
          </button>
        ) : null}
        {decides && issue.piece && people.length ? (
          <button type="button" className={plainButton} onClick={() => setOpen('cut')}>
            Ask somebody who had it
          </button>
        ) : null}
      </div>
      {open === 'answer' ? <AnswerDialog issue={issue} decides={decides} onDone={done} onClose={() => setOpen(null)} /> : null}
      {open === 'withdraw' ? <WithdrawDialog issue={issue} onDone={done} onClose={() => setOpen(null)} /> : null}
      {open === 'cut' ? <AskWorker issueId={issue.id} people={people} loss={(issue.amount ?? office?.proposedAmount ?? 0) + (issue.work ?? 0)} about={`${issue.piece}, ${issue.orderNumber}`} onDone={done} onClose={() => setOpen(null)} /> : null}
    </article>
  )
}

const openings: Record<ClaimSolution, string> = {
  repair: 'We are sorry. We repair the piece, and it costs you nothing.',
  replacement: 'We are sorry. We buy the same piece new for you.',
  exchange: 'We are sorry. We bring you your own piece and take the other one back. The price of the work comes off your next order.',
  money: 'We are sorry. We pay for the piece, and the work on it costs you nothing.',
  nothing: 'We have looked at the photos from before the work.'
}

function AnswerDialog({ issue, decides, onDone, onClose }: { issue: IssueResponse; decides: boolean; onDone: () => void; onClose: () => void }) {
  const [solution, setSolution] = useState<ClaimSolution | null>(issue.office?.proposal ?? null)
  const [amount, setAmount] = useState(String(issue.office?.proposedAmount ?? ''))
  const [answer, setAnswer] = useState(issue.office?.proposedAnswer ?? '')
  const { busy, run } = useAction()
  const possible = (Object.entries(solutionNames) as [ClaimSolution, string][]).filter(([one]) => issue.piece || one === 'nothing').filter(([one]) => (one === 'exchange') === (issue.type === 'wrong_item') || one === 'money' || one === 'nothing')

  function choose(one: ClaimSolution) {
    // Only as long as nobody has written an own text
    if (!answer.trim() || Object.values(openings).includes(answer)) setAnswer(openings[one])
    setSolution(one)
  }

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(`/admin/issues/${issue.id}/${decides ? 'decision' : 'proposal'}`, { method: 'PUT', body: { solution, amount: solution === 'money' ? Number(amount) : null, answer: answer.trim() } })
      onDone()
    }, decides ? 'Decided. The customer reads it now' : 'Saved. The owner decides')
  }

  return (
    <Dialog title={`${decides ? 'Decide' : 'Proposal'}: ${issue.piece ?? issue.orderNumber}`} save={busy ? 'Saving…' : decides ? 'Decide, and tell the customer' : 'Send to the owner'} busy={busy || !solution || !answer.trim()} onSubmit={save} onClose={onClose}>
      <Choice label="What do we do?" options={possible.map(([one, name]) => [one, !issue.piece && one === 'nothing' ? 'Only an answer' : name])} chosen={solution ? [solution] : []} onChoose={choose} />
      {solution === 'money' ? (
        <Field label={`Amount in taka, at most ${formatBdt(issue.limit ?? 0)}`}>
          <input {...amountInput} min={1} max={issue.limit ?? undefined} className={`${inputStyle} text-2xl font-bold`} value={amount} onChange={(event) => setAmount(event.target.value)} />
        </Field>
      ) : null}
      {solution === 'money' && issue.work ? <p className="text-sm text-gray-700">The {formatBdt(issue.work)} for the work go back on top.</p> : null}
      <Field label="What the customer reads">
        <textarea className={inputStyle} rows={5} required maxLength={1000} value={answer} onChange={(event) => setAnswer(event.target.value)} />
      </Field>
      {decides ? <p className="text-sm font-semibold text-ironman-navy">A decision stays as it is. {solution === 'money' ? 'The accounts admin gets a message and pays it within 5 working days.' : ''}</p> : null}
    </Dialog>
  )
}

function WithdrawDialog({ issue, onDone, onClose }: { issue: IssueResponse; onDone: () => void; onClose: () => void }) {
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(`/admin/issues/${issue.id}/withdraw`, { method: 'PUT', body: { text: reason.trim() } })
      onDone()
    }, 'Taken back. The customer gets a message')
  }

  return (
    <Dialog title="Take the answer back?" save={busy ? 'Saving…' : 'Take it back'} busy={busy || !reason.trim()} onSubmit={save} onClose={onClose}>
      <p className="text-gray-700">Nothing was paid yet, so the {formatBdt(issue.amount ?? 0)} are not sent.</p>
      <ReasonField label="Reason, the customer reads it" value={reason} onChange={setReason} often={['We have found it, and it comes back to you']} />
    </Dialog>
  )
}
