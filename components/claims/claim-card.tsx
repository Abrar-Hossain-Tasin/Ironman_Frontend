'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { useLocale } from 'next-intl'
import { AskWorker } from '@/components/claims/ask-worker'
import { AskCustomer } from '@/components/claims/ask-customer'
import { ClaimQuestions } from '@/components/claims/claim-questions'
import { PhotoRow } from '@/components/photos/photo-row'
import { Choice } from '@/components/ui/choice'
import { AmountInput } from '@/components/ui/amount-input'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { ageText, issueNames, solutionNames, solutionText, sumsIn } from '@/lib/claims'
import { momentText } from '@/lib/days'
import { officeOrderPage } from '@/lib/menu'
import { pieces } from '@/lib/orders'
import { markName } from '@/lib/shop'
import { useAction } from '@/lib/use-action'
import { cn, formatBdt, localPhone } from '@/lib/utils'
import { say } from '@/lib/words/words'
import type { ClaimSolution, IssueResponse } from '@/types/claims'

const card = 'card p-5 sm:p-6'

/** One report with everything that is needed to decide it: photos from before, who had it, the limit and the proposal. */
export function ClaimCard({ issue, all, onChanged }: { issue: IssueResponse; all: IssueResponse[]; onChanged: () => void }) {
  const decides = useRight('DECIDE')
  const asks = useRight('CLAIMS')
  const [open, setOpen] = useState<'answer' | 'ask' | 'withdraw' | 'cut' | null>(null)
  const [isLate, setIsLate] = useState(() => new Date(issue.answerDueAt).getTime() < Date.now())
  const office = issue.office
  const isOpen = issue.status === 'open' || issue.status === 'in_review'
  const waits = issue.questions.some((one) => !one.answer)
  const groups = office ? sameSaid(office.pieces) : []
  const people = office ? [...new Map(office.pieces.flatMap((one) => one.people).map((person) => [person.id, person])).values()] : []
  // Two reports about the same kind of clothes in one order: two pieces, or one piece told twice
  const alike = issue.reportedBy && issue.piece ? all.filter((one) => one.id !== issue.id && one.orderId === issue.orderId && one.piece === issue.piece && one.reportedBy && !one.withdrawn).length : 0
  const done = () => (setOpen(null), setIsLate(false), onChanged())

  return (
    <article data-order={issue.orderId} className={cn(card, isOpen && isLate && 'border-2 border-alarm')} aria-label={`${issueNames[issue.type]}, ${issue.orderNumber}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="heading">
          {issue.reportedBy ? issueNames[issue.type] : 'Lost, nobody found it in time'}
          {issue.piece ? `: ${issue.piece}` : ''}
        </h2>
        <Badge label={isOpen ? (decides ? 'You can decide now' : issue.status === 'open' ? 'Needs a proposal' : 'Needs the owner') : issue.withdrawn ? 'Taken back' : 'Answered'} tone={isOpen ? 'red' : 'gray'} />
      </div>
      <p>
        <Link href={officeOrderPage(issue.orderId)} className="link">{issue.orderNumber}</Link>, {office?.customer}
        {office?.phone ? (
          <>
            ,{' '}
            <a href={`tel:${office.phone}`} className="link">
              {localPhone(office.phone)}
            </a>
          </>
        ) : null}
      </p>
      {isOpen ? (
        <p className={cn('font-bold', isLate && 'text-bad')}>
          {isLate ? 'The answer is late. It was promised until' : 'Answer until'} {momentText(issue.answerDueAt)}
        </p>
      ) : null}
      {issue.reportedBy ? <p className="mt-2">“{issue.description}”, {momentText(issue.createdAt)}</p> : null}
      {isOpen && alike ? <p className="note-warn mt-2 font-bold">There is another report about the same kind of clothes in this order. Please ask the customer first: is it a second piece, or the same one reported twice?</p> : null}
      {issue.photos.length ? (
        <div className="mt-2">
          <p className="text-sm font-bold">From the customer</p>
          <PhotoRow photos={issue.photos} of={issue.piece ?? 'the report'} />
        </div>
      ) : isOpen && issue.reportedBy && issue.type !== 'late' ? (
        <p className="mt-2 font-bold text-warn">The customer has not added a photo.</p>
      ) : null}
      <ClaimQuestions issue={issue} />

      {office && office.pieces.length ? (
        <div className="well mt-4 space-y-2 p-4 text-sm text-muted">
          <p className="font-bold">{office.pieces.length > 1 ? `What we know about the ${office.pieces.length} pieces of this line` : 'What we know about it'}</p>
          {groups.map(({ count, one: { note, lost, people: hands } }, index) => (
            <div key={note.id} className={index ? 'border-t border-line pt-2' : undefined}>
              {groups.length > 1 ? <p className="font-bold">{pieces(count)}</p> : null}
              <p>
                {note.marks.length || note.notes.length ? `Recorded before the work: ${[...note.marks.map((mark) => markName(mark).toLowerCase()), ...note.notes.map((text) => `“${text}”`)].join(', ')}.` : 'Nothing was written down before the work.'}
                {note.photos.length ? '' : ' No photo from before.'}
                {lost ? ' It is lost.' : ''}
              </p>
              {note.foundInWork.map((text) => <p key={text}>Found during the work: {text}</p>)}
              {note.photos.length ? <div className="mt-1"><p className="font-bold">Photo from before the work</p><PhotoRow photos={note.photos} of={note.clothing} /></div> : null}
              {hands.map((person) => <p key={person.what}>{`${person.name} ${person.what}`}</p>)}
            </div>
          ))}
        </div>
      ) : null}

      {issue.limit ? (
        <p className="mt-3">
          At most <strong className="text-xl">{formatBdt(issue.limit)}</strong>
          {issue.work ? <> and the <strong>{formatBdt(issue.work)}</strong> for the work</> : null}.{' '}
          {issue.customerPrice === null ? <span className="font-bold text-bad">The customer has not said yet what it cost and how old it is.</span> : issue.ageMonths === null ? <span className="font-bold text-bad">{`The customer says: it did cost ${formatBdt(issue.customerPrice)}. Nobody knows yet how old it is.`}</span> : `The customer says: it did cost ${formatBdt(issue.customerPrice)}, ${ageText(issue.ageMonths)} ago.`}
        </p>
      ) : null}

      {isOpen && office?.proposal ? (
        <div className="well mt-4 p-4">
          <p className="font-bold">
            {office.proposedBy} proposes: {solutionText(office.proposal, issue.piece)}
            {office.proposedAmount ? `, ${formatBdt(office.proposedAmount)}` : ''}
          </p>
          <p className="mt-1 text-sm">{`${office.proposedBy} suggests this answer to the customer. The customer has not seen it yet:`}</p>
          <p className="typed">“{office.proposedAnswer}”</p>
        </div>
      ) : null}
      {!isOpen ? (
        <div className="well mt-4 p-4">
          <p className="font-bold">
            {solutionText(issue.solution, issue.piece)}
            {issue.amount ? `, ${formatBdt(issue.amount)}${(issue.paid ?? 0) >= issue.amount ? ', paid' : issue.withdrawn ? '' : ', not paid yet'}` : ''}
          </p>
          <p>“{issue.answer}”</p>
          <p className="text-sm">
            {office?.answeredBy}
            {issue.answeredAt ? `, ${momentText(issue.answeredAt)}` : ''}
          </p>
          {issue.withdrawn ? <p className="font-bold">Taken back: “{issue.withdrawn}”</p> : null}
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-3">
        {isOpen ? (
          <button type="button" className={mainButton} aria-label={`${decides ? 'Decide' : office?.proposal ? 'Change the proposal' : 'Propose an answer'}: ${issue.orderNumber}`} onClick={() => setOpen('answer')}>
            {decides ? 'Decide' : office?.proposal ? 'Change the proposal' : 'Propose an answer'}
          </button>
        ) : null}
        {isOpen && asks ? (
          <button type="button" className={plainButton} disabled={waits} aria-label={`Ask the customer: ${issue.orderNumber}`} onClick={() => setOpen('ask')}>
            {waits ? 'Waits for the customer' : 'Ask the customer'}
          </button>
        ) : null}
        {decides && !isOpen && issue.solution === 'money' && !issue.withdrawn && !issue.paid ? (
          <button type="button" className={plainButton} onClick={() => setOpen('withdraw')}>
            {isLost(issue) ? 'Take it back, we found it' : 'Take back the answer'}
          </button>
        ) : null}
        {decides && issue.piece && people.length ? (
          <button type="button" className={plainButton} onClick={() => setOpen('cut')}>
            Ask somebody who had it
          </button>
        ) : null}
      </div>
      {open === 'answer' ? <AnswerDialog issue={issue} decides={decides} onDone={done} onClose={() => setOpen(null)} /> : null}
      {open === 'ask' ? <AskCustomer issue={issue} onDone={done} onClose={() => setOpen(null)} /> : null}
      {open === 'withdraw' ? <WithdrawDialog issue={issue} onDone={done} onClose={() => setOpen(null)} /> : null}
      {open === 'cut' ? <AskWorker issueId={issue.id} people={people} loss={(issue.amount ?? office?.proposedAmount ?? 0) + (issue.work ?? 0)} about={`${issue.piece}, ${issue.orderNumber}`} onDone={done} onClose={() => setOpen(null)} /> : null}
    </article>
  )
}

type Known = NonNullable<IssueResponse['office']>['pieces'][number]

/** Five towels with the same story need it only once. */
function sameSaid(all: Known[]) {
  const groups = new Map<string, { count: number; one: Known }>()
  for (const one of all) {
    const { note, lost, people } = one
    const said = note.photos.length ? note.id : JSON.stringify([note.marks, note.notes, note.foundInWork, lost, people.map((person) => [person.id, person.what])])
    const group = groups.get(said)
    if (group) group.count++
    else groups.set(said, { count: 1, one })
  }
  return [...groups.values()]
}

const openings: Record<ClaimSolution, string> = {
  repair: 'We are sorry. We will repair the item at no cost to you.',
  replacement: 'We are sorry. We will replace the item with a new one of the same kind.',
  exchange: 'We are sorry. We will bring you your own item and collect the other one. The price of the work will be deducted from your next order.',
  money: 'We are sorry. We will compensate you for the item, and you will not be charged for the work on it.',
  nothing: 'We have reviewed the photos taken before the work.'
}
/** Without a photo nobody may say that there was one. */
const noPhotoOpening = 'We have checked everything that was recorded about your order.'

/** It can turn up again. What is damaged is not found. */
const isLost = (issue: IssueResponse) => issue.type === 'missing' || !issue.reportedBy

function AnswerDialog({ issue, decides, onDone, onClose }: { issue: IssueResponse; decides: boolean; onDone: () => void; onClose: () => void }) {
  const [solution, setSolution] = useState<ClaimSolution | null>(issue.office?.proposal ?? null)
  const [amount, setAmount] = useState(String(issue.office?.proposedAmount ?? ''))
  const [answer, setAnswer] = useState(issue.office?.proposedAnswer ?? '')
  const { busy, run } = useAction()
  // A ready sentence is kept in English, so the customer reads it in the own language. The box shows it like the page
  const language = useLocale()
  const ready = [...Object.values(openings), noPhotoOpening]
  const hasPhoto = issue.office?.pieces.some(({ note }) => note.photos.length > 0)
  const keep = (typed: string) => setAnswer(ready.find((text) => say(text, language) === typed) ?? typed)
  // The customer would read one sum and get another one
  const right = solution === 'money' ? [Number(amount), Number(amount) + (issue.work ?? 0), issue.work ?? 0] : []
  const wrongSum = solution && (solution !== 'money' || Number(amount) > 0) ? sumsIn(answer).find((sum) => !right.includes(sum)) : undefined
  const proposer = decides && answer && answer === issue.office?.proposedAnswer ? issue.office.proposedBy : null
  const possible = (Object.entries(solutionNames) as [ClaimSolution, string][]).filter(([one]) => issue.piece || one === 'nothing').filter(([one]) => (one === 'exchange') === (issue.type === 'wrong_item') || one === 'money' || one === 'nothing')

  function choose(one: ClaimSolution) {
    // Only as long as nobody has written an own text
    if (!answer.trim() || ready.includes(answer)) setAnswer(one === 'nothing' && !hasPhoto ? noPhotoOpening : openings[one])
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
      <Choice label="What do we do?" options={possible.map(([one]) => [one, solutionText(one, issue.piece)])} chosen={solution ? [solution] : []} onChoose={choose} />
      {solution === 'money' ? (
        <Field label={`Amount in taka, at most ${formatBdt(issue.limit ?? 0)}`}>
          <AmountInput min={1} max={issue.limit ?? undefined} className={`${inputStyle} text-2xl font-bold`} value={amount} onChange={(event) => setAmount(event.target.value)} />
        </Field>
      ) : null}
      {solution === 'money' && issue.work ? <p className="text-sm text-muted">The {formatBdt(issue.work)} for the work go back on top.</p> : null}
      <Field label="What the customer reads">
        <textarea className={inputStyle} rows={5} required maxLength={1000} value={ready.includes(answer) ? say(answer, language) : answer} onChange={(event) => keep(event.target.value)} />
      </Field>
      {proposer ? <p className="text-sm">{`This text is from ${proposer}. You can change it.`}</p> : null}
      {wrongSum !== undefined ? (
        <p role="alert" className="note-warn font-bold">
          {solution === 'money' ? `The text says ${formatBdt(wrongSum)}, but the amount is ${formatBdt(Number(amount))}. Please make them the same.` : `The text says ${formatBdt(wrongSum)}, but no money is chosen.`}
        </p>
      ) : null}
      {decides ? <p className="text-sm font-bold">A decision cannot be changed. {solution === 'money' ? 'The accounts admin gets a message and pays it within 5 working days.' : ''}</p> : null}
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
      <p>Nothing was paid yet, so the {formatBdt(issue.amount ?? 0)} are not sent.</p>
      <ReasonField label="Reason (visible to the customer)" value={reason} onChange={setReason} often={isLost(issue) ? ['We have found the item and will return it to you'] : ['This answer was a mistake. We will call you']} />
    </Dialog>
  )
}
