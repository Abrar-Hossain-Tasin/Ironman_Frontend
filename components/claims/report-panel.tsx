'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { AddPhoto } from '@/components/claims/add-photo'
import { AnswerQuestion, ClaimQuestions } from '@/components/claims/claim-questions'
import { isWhole, noWorth, WorthFields, worthOf } from '@/components/claims/worth-fields'
import { useShopNumbers } from '@/components/layout/shop-facts'
import { PhotoRow } from '@/components/photos/photo-row'
import { Choice } from '@/components/ui/choice'
import { Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { ageText, issueNames, needsPiece, solutionNames, toldAbout } from '@/lib/claims'
import { momentText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import { formatBdt, localPhone } from '@/lib/utils'
import type { IssueType, OrderResponse } from '@/types'
import type { IssueResponse } from '@/types/claims'

type ReportPanelProps = {
  order: OrderResponse
  /** For somebody who calls, also after the time for it. */
  forOffice?: boolean
}

/** Something is damaged, missing or wrong. The answer of the shop stands below the report. */
export function ReportPanel({ order, forOffice = false }: ReportPanelProps) {
  const [issues, setIssues] = useState<IssueResponse[] | null>(null)
  const numbers = useShopNumbers()
  const [open, setOpen] = useState(false)
  const [isOver, setIsOver] = useState(false)
  const until = order.reportUntil

  const load = useCallback(async () => {
    setIssues(await apiFetch<IssueResponse[]>(`/orders/${order.id}/issues`).catch(() => []))
  }, [order.id])
  useEffect(() => {
    void load()
    // With every new state of the order, because a lost piece writes its own report
  }, [load, order.updatedAt])
  useEffect(() => {
    if (until && !forOffice) setIsOver(new Date(until).getTime() < Date.now())
  }, [until, forOffice])

  if (!issues || (!until && !issues.length)) return null
  const put = (issue: IssueResponse) => setIssues((now) => [issue, ...(now ?? []).filter((one) => one.id !== issue.id)])

  return (
    <section className="card p-5 sm:p-6" aria-label="There is a problem">
      <h2 className="heading">Is there a problem?</h2>
      {until ? (
        isOver && !forOffice ? (
          <p className="mt-1">
            The {numbers?.claimHours ?? 48} hours for reporting a problem here have passed.{' '}
            {numbers?.shopPhone ? (
              <>
                Please call us:{' '}
                <a href={`tel:${numbers.shopPhone}`} className="link">
                  {localPhone(numbers.shopPhone)}
                </a>
              </>
            ) : (
              'Please call us.'
            )}
          </p>
        ) : (
          <>
            <p className="mt-1">
              {forOffice ? 'Record the problem for a customer who calls.' : `If an item is damaged, missing or not yours, please tell us by ${momentText(until)}.`} A written answer follows within {numbers?.answerHours ?? 48} hours.
            </p>
            {open ? null : (
              <button type="button" className={`${plainButton} mt-3`} onClick={() => setOpen(true)}>
                Report a problem
              </button>
            )}
          </>
        )
      ) : null}
      {open ? <ReportForm order={order} before={issues} onClose={() => setOpen(false)} onSaved={(issue) => (put(issue), setOpen(false))} /> : null}
      <ul className="mt-4 space-y-3">
        {issues.map((issue) => (
          <li key={issue.id}>
            <Report issue={issue} forOffice={forOffice} onChanged={put} />
          </li>
        ))}
      </ul>
    </section>
  )
}

const types = Object.entries(issueNames) as [IssueType, string][]

function ReportForm({ order, before, onSaved, onClose }: { order: OrderResponse; before: IssueResponse[]; onSaved: (issue: IssueResponse) => void; onClose: () => void }) {
  const [type, setType] = useState<IssueType | null>(null)
  const [itemId, setItemId] = useState(order.items.length === 1 ? order.items[0].id : '')
  const [description, setDescription] = useState('')
  const [worth, setWorth] = useState(noWorth)
  const { busy, run } = useAction()
  const [isAnother, setIsAnother] = useState(false)
  const isAboutPiece = type !== null && needsPiece(type)
  const item = isAboutPiece ? order.items.find((one) => one.id === itemId) : undefined
  const told = item ? toldAbout(item, before) : 'nothing'

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      if (isAboutPiece && !itemId) throw new Error('Please select the item concerned.')
      onSaved(
        await apiFetch<IssueResponse>(`/orders/${order.id}/issues`, {
          method: 'POST',
          body: { type, description: description.trim(), itemId: isAboutPiece ? itemId : null, ...(isAboutPiece ? worthOf(worth) : null) }
        })
      )
    }, 'Your report has been received. You can now add photos')
  }

  return (
    <form onSubmit={save} className="well mt-4 space-y-4 p-4">
      <Choice label="What is the problem?" options={types} chosen={type ? [type] : []} onChoose={setType} />
      {isAboutPiece ? <Choice label="Which item?" options={order.items.map((item) => [item.id, `${item.clothingTypeName}, ${item.serviceCategoryName}`])} chosen={[itemId]} onChoose={setItemId} /> : null}
      <Field label="What happened?">
        <textarea className={inputStyle} rows={3} required maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} />
      </Field>
      {isAboutPiece ? (
        <div>
          <WorthFields worth={worth} onChange={setWorth} />
          <p className="mt-1 text-sm text-muted">An estimate is fine. You can also provide this later; we need it only if we have to compensate you for the item.</p>
        </div>
      ) : null}
      {told === 'all' ? (
        <p role="status" className="note-warn font-bold">
          <span>This has been reported already.</span> <span>Our answer, or the day until which it comes, stands with that report.</span> <span>{'For anything new about it, choose “Something else”.'}</span>
        </p>
      ) : null}
      {told === 'some' ? (
        <label className="note-warn flex min-h-11 items-center gap-3 font-bold">
          <input type="checkbox" required checked={isAnother} onChange={(event) => setIsAnother(event.target.checked)} />
          <span>You have already reported one of these items. This report is about another one.</span>
        </label>
      ) : null}
      <p className="text-sm font-bold">You can add photos after sending the report.</p>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className={mainButton} disabled={busy || !type || !description.trim() || told === 'all'}>
          {busy ? 'Sending…' : 'Send'}
        </button>
        <button type="button" className={plainButton} onClick={onClose}>
          Not now
        </button>
      </div>
    </form>
  )
}

function Report({ issue, forOffice, onChanged }: { issue: IssueResponse; forOffice: boolean; onChanged: (issue: IssueResponse) => void }) {
  const [worth, setWorth] = useState(() => ({ ...noWorth, price: issue.customerPrice === null ? '' : String(issue.customerPrice), years: issue.ageMonths === null ? '' : String(Math.floor(issue.ageMonths / 12)), months: issue.ageMonths === null ? '' : String(issue.ageMonths % 12) }))
  const { busy, run } = useAction()
  const isOpen = issue.status === 'open' || issue.status === 'in_review'
  const mayBePaid = isOpen && issue.piece !== null && issue.type !== 'wrong_item'

  function saveWorth(event: FormEvent) {
    event.preventDefault()
    void run(async () => onChanged(await apiFetch<IssueResponse>(`/orders/issues/${issue.id}/worth`, { method: 'PUT', body: worthOf(worth) })), 'Saved')
  }

  return (
    <article className={isOpen ? 'note-warn' : 'well px-4 py-3'}>
      <p className="font-bold">
        {issue.reportedBy ? issueNames[issue.type] : 'We could not find this item'}
        {issue.piece ? `: ${issue.piece}` : ''}
      </p>
      <p>{issue.reportedBy ? `“${issue.description}”` : 'We have looked everywhere and now consider this item lost. You will not be charged for the work on it, and we will compensate you for the item.'}</p>
      {issue.customerPrice === null ? null : (
        <p className="text-sm">
          <span>Price when it was new: {formatBdt(issue.customerPrice)}.</span> {issue.ageMonths === null ? null : <span>Age of the item: {ageText(issue.ageMonths)}.</span>}
        </p>
      )}
      <p className="text-sm">{momentText(issue.createdAt)}</p>
      {issue.photos.length ? (
        <div className="mt-2">
          <PhotoRow photos={issue.photos} of={issue.piece ?? 'the report'} />
        </div>
      ) : null}
      <ClaimQuestions issue={issue} />
      {isOpen && issue.questions.some((one) => !one.answer) ? <AnswerQuestion issue={issue} forOffice={forOffice} onChanged={onChanged} /> : null}
      {mayBePaid && issue.limit ? (
        <p className="mt-2 text-sm">
          {issue.type === 'missing' ? 'If we do not find it, we pay' : 'If it cannot be repaired, we pay'} what it is worth today: at most <strong>{formatBdt(issue.limit)}</strong>
          {issue.work ? `, and the ${formatBdt(issue.work)} for the work` : ''}.
        </p>
      ) : null}
      {mayBePaid && (issue.customerPrice === null || issue.ageMonths === null) ? (
        <form onSubmit={saveWorth} className="mt-3 space-y-3 border-t border-line pt-3">
          <p className="font-bold">{forOffice ? 'Please ask the customer for this. It is needed only if we have to pay for the item. An estimate is fine:' : 'We need this only if we have to compensate you for the item. An estimate is fine:'}</p>
          <WorthFields worth={worth} onChange={setWorth} required />
          <button type="submit" className={mainButton} disabled={busy || !isWhole(worth)}>
            Save
          </button>
        </form>
      ) : null}
      {isOpen ? (
        <>
          <p className="mt-2 font-bold">We will answer by {momentText(issue.answerDueAt)}.</p>
          <div className="mt-2">
            <AddPhoto issue={issue} onAdded={onChanged} />
          </div>
        </>
      ) : (
        <div className="mt-3 border-t border-line pt-3">
          <p className="font-bold">
            {issue.piece || (issue.solution ?? 'nothing') !== 'nothing' ? (
              <>
                Our answer: {solutionNames[issue.solution ?? 'nothing']}
                {issue.amount ? `, ${formatBdt(issue.amount)}` : ''}
              </>
            ) : (
              'Our answer'
            )}
          </p>
          <p translate="no">{issue.answer}</p>
          {issue.answeredAt ? <p className="text-sm">{momentText(issue.answeredAt)}</p> : null}
          {issue.amount && !issue.withdrawn ? <p className="mt-1 text-sm font-bold">{issue.work ? `${formatBdt(issue.amount)} for the item and ${formatBdt(issue.work)} for the work, ${formatBdt(issue.amount + issue.work)} in total. ` : ''}{(issue.paid ?? 0) >= issue.amount ? 'The money has been sent.' : 'You will receive the money within 5 working days, by bKash or in cash.'}</p> : null}
          {issue.withdrawn ? <p className="mt-1 font-bold">This answer has been withdrawn: {issue.withdrawn}</p> : null}
          {forOffice ? null : <p className="mt-1 text-sm">If you do not agree, please call us, or send a new report while the reporting period is open.</p>}
        </div>
      )}
    </article>
  )
}
