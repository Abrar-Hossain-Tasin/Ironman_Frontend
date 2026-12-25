'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { AddPhoto } from '@/components/claims/add-photo'
import { noWorth, WorthFields, worthOf } from '@/components/claims/worth-fields'
import { PhotoRow } from '@/components/photos/photo-row'
import { Choice } from '@/components/ui/choice'
import { Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { apiFetch, endpoints } from '@/lib/api'
import { issueNames, needsPiece, solutionNames } from '@/lib/claims'
import { momentText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import { formatBdt, localPhone } from '@/lib/utils'
import type { IssueType, OrderResponse, ShopNumbersResponse } from '@/types'
import type { IssueResponse } from '@/types/claims'

type ReportPanelProps = {
  order: OrderResponse
  /** For somebody who calls, also after the 48 hours. */
  forOffice?: boolean
}

/** Something is damaged, missing or wrong. The answer of the shop stands below the report. */
export function ReportPanel({ order, forOffice = false }: ReportPanelProps) {
  const [issues, setIssues] = useState<IssueResponse[] | null>(null)
  const [numbers, setNumbers] = useState<ShopNumbersResponse | null>(null)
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
    if (until && !forOffice) {
      setIsOver(new Date(until).getTime() < Date.now())
      apiFetch<ShopNumbersResponse>(endpoints.shopNumbers).then(setNumbers, () => {})
    }
  }, [until, forOffice])

  if (!issues || (!until && !issues.length)) return null
  const put = (issue: IssueResponse) => setIssues((now) => [issue, ...(now ?? []).filter((one) => one.id !== issue.id)])

  return (
    <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft" aria-label="Something is wrong">
      <h2 className="text-lg font-bold text-ironman-navy">Something is wrong?</h2>
      {until ? (
        isOver && !forOffice ? (
          <p className="mt-1 text-gray-700">
            The {numbers?.claimHours ?? 48} hours for a report here are over.{' '}
            {numbers?.shopPhone ? (
              <>
                Please call us:{' '}
                <a href={`tel:${numbers.shopPhone}`} className="font-bold text-ironman-red">
                  {localPhone(numbers.shopPhone)}
                </a>
              </>
            ) : (
              'Please call us.'
            )}
          </p>
        ) : (
          <>
            <p className="mt-1 text-gray-700">
              {forOffice ? 'Write it down for a customer who calls.' : `Damaged, missing or not yours: tell us until ${momentText(until)}.`} The answer comes in writing within 48 hours.
            </p>
            {open ? null : (
              <button type="button" className={`${plainButton} mt-3`} onClick={() => setOpen(true)}>
                Report something
              </button>
            )}
          </>
        )
      ) : null}
      {open ? <ReportForm order={order} onClose={() => setOpen(false)} onSaved={(issue) => (put(issue), setOpen(false))} /> : null}
      <ul className="mt-4 space-y-3">
        {issues.map((issue) => (
          <li key={issue.id}>
            <Report issue={issue} onChanged={put} />
          </li>
        ))}
      </ul>
    </section>
  )
}

const types = Object.entries(issueNames) as [IssueType, string][]

function ReportForm({ order, onSaved, onClose }: { order: OrderResponse; onSaved: (issue: IssueResponse) => void; onClose: () => void }) {
  const [type, setType] = useState<IssueType>('damage')
  const [itemId, setItemId] = useState(order.items.length === 1 ? order.items[0].id : '')
  const [description, setDescription] = useState('')
  const [worth, setWorth] = useState(noWorth)
  const { busy, run } = useAction()
  const isAboutPiece = needsPiece(type)

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      if (isAboutPiece && !itemId) throw new Error('Which piece is it? Please choose it.')
      onSaved(
        await apiFetch<IssueResponse>(`/orders/${order.id}/issues`, {
          method: 'POST',
          body: { type, description: description.trim(), itemId: isAboutPiece ? itemId : null, ...(isAboutPiece ? worthOf(worth) : null) }
        })
      )
    }, 'We have it. You can add photos now')
  }

  return (
    <form onSubmit={save} className="mt-4 space-y-4 rounded-lg bg-ironman-navy-50 p-4">
      <Choice label="What is it?" options={types} chosen={[type]} onChoose={setType} />
      {isAboutPiece ? <Choice label="Which piece?" options={order.items.map((item) => [item.id, `${item.clothingTypeName}, ${item.serviceCategoryName}`])} chosen={[itemId]} onChoose={setItemId} /> : null}
      <Field label="What happened?">
        <textarea className={`${inputStyle} bg-white`} rows={3} required maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} />
      </Field>
      {isAboutPiece ? (
        <div>
          <WorthFields worth={worth} onChange={setWorth} />
          <p className="mt-1 text-sm text-gray-600">If you do not know it exactly, write what you think. You can also tell us later: we need it only if we have to pay for the piece.</p>
        </div>
      ) : null}
      <p className="text-sm font-semibold text-ironman-navy">After “Send” you can add photos.</p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={mainButton} disabled={busy || !description.trim()}>
          {busy ? 'Sending…' : 'Send'}
        </button>
        <button type="button" className={plainButton} onClick={onClose}>
          Not now
        </button>
      </div>
    </form>
  )
}

function Report({ issue, onChanged }: { issue: IssueResponse; onChanged: (issue: IssueResponse) => void }) {
  const [worth, setWorth] = useState(noWorth)
  const { busy, run } = useAction()
  const isOpen = issue.status === 'open' || issue.status === 'in_review'
  const mayBePaid = isOpen && issue.piece !== null && issue.type !== 'wrong_item'

  function saveWorth(event: FormEvent) {
    event.preventDefault()
    void run(async () => onChanged(await apiFetch<IssueResponse>(`/orders/issues/${issue.id}/worth`, { method: 'PUT', body: worthOf(worth) })), 'Saved')
  }

  return (
    <article className={`rounded-lg border p-3 text-gray-700 ${isOpen ? 'border-yellow-400 bg-yellow-50' : 'border-ironman-navy-100'}`}>
      <p className="font-bold text-ironman-navy">
        {issue.reportedBy ? issueNames[issue.type] : 'We could not find it'}
        {issue.piece ? `: ${issue.piece}` : ''}
      </p>
      <p>{issue.reportedBy ? `“${issue.description}”` : 'We looked for 48 hours. It counts as lost, the work on it costs nothing, and we pay for the piece.'}</p>
      <p className="text-sm">{momentText(issue.createdAt)}</p>
      {issue.photos.length ? (
        <div className="mt-2">
          <PhotoRow photos={issue.photos} of={issue.piece ?? 'the report'} />
        </div>
      ) : null}
      {mayBePaid && issue.limit ? (
        <p className="mt-2 text-sm">
          If it cannot be repaired, we pay what it is worth today: at most <strong>{formatBdt(issue.limit)}</strong>
          {issue.work ? `, and the ${formatBdt(issue.work)} for the work` : ''}.
        </p>
      ) : null}
      {mayBePaid && issue.customerPrice === null ? (
        <form onSubmit={saveWorth} className="mt-3 space-y-2 rounded-lg bg-white p-3">
          <p className="font-semibold text-ironman-navy">We need this from you to answer. If you do not know it exactly, write what you think:</p>
          <WorthFields worth={worth} onChange={setWorth} required />
          <button type="submit" className={mainButton} disabled={busy || !worthOf(worth)}>
            Save
          </button>
        </form>
      ) : null}
      {isOpen ? (
        <>
          <p className="mt-2 font-semibold text-ironman-navy">Our answer comes by {momentText(issue.answerDueAt)}.</p>
          <div className="mt-2">
            <AddPhoto issue={issue} onAdded={onChanged} />
          </div>
        </>
      ) : (
        <div className="mt-3 rounded-lg bg-ironman-navy-50 p-3">
          <p className="font-bold text-ironman-navy">
            Our answer: {solutionNames[issue.solution ?? 'nothing']}
            {issue.amount ? `, ${formatBdt(issue.amount)}` : ''}
          </p>
          <p>{issue.answer}</p>
          {issue.answeredAt ? <p className="text-sm">{momentText(issue.answeredAt)}</p> : null}
          {issue.amount && !issue.withdrawn ? <p className="mt-1 text-sm font-semibold">{issue.work ? `${formatBdt(issue.amount)} for the piece and ${formatBdt(issue.work)} for the work, together ${formatBdt(issue.amount + issue.work)}. ` : ''}{(issue.paid ?? 0) >= issue.amount ? 'The money is sent.' : 'The money comes within 5 working days, with bKash or in cash.'}</p> : null}
          {issue.withdrawn ? <p className="mt-1 font-semibold">This does not count any more: {issue.withdrawn}</p> : null}
          <p className="mt-1 text-sm">You do not agree? Please call us, or answer us with a new report as long as it is possible.</p>
        </div>
      )}
    </article>
  )
}
