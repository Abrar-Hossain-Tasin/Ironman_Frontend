'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { useLocale } from 'next-intl'
import { Dialog, Field, inputStyle, mainButton, ReasonField } from '@/components/ui/form'
import { Sure } from '@/components/ui/sure'
import { DateInput } from '@/components/ui/date-input'
import { AmountInput } from '@/components/ui/amount-input'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge, StatusBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { momentText, shopTime } from '@/lib/days'
import { inLanguage } from '@/lib/shop'
import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
import type { CouponResponse } from '@/types'

/** "Active" only while a customer can really use it. */
function CouponBadge({ coupon }: { coupon: CouponResponse }) {
  const now = new Date()
  if (coupon.active && coupon.validTo && new Date(coupon.validTo) < now) return <Badge label="Expired" tone="gray" />
  if (coupon.active && coupon.maxUses && coupon.currentUses >= coupon.maxUses) return <Badge label="Used up" tone="gray" />
  if (coupon.active && coupon.validFrom && new Date(coupon.validFrom) > now) return <Badge label="Starts later" tone="yellow" />
  return <StatusBadge status={coupon.active ? 'active' : 'switched_off'} />
}

export function AdminCoupons() {
  const language = useLocale()
  const [coupons, setCoupons] = useState<CouponResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  /** The one in the form, or "new". */
  const [editing, setEditing] = useState<CouponResponse | 'new' | null>(null)

  const load = useCallback(async () => {
    try {
      setCoupons(await apiFetch<CouponResponse[]>('/admin/coupons'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The coupons could not be loaded.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  if (!coupons) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={6} />
  return (
    <>
      <button type="button" onClick={() => setEditing('new')} className={mainButton}>
        <Plus className="h-5 w-5" aria-hidden />
        Create coupon
      </button>
      {coupons.length ? (
        <ul className="card lines mt-6 px-5">
          {coupons.map((coupon) => (
            <li key={coupon.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
              <div className="min-w-0 flex-1 basis-72">
                <p className="flex flex-wrap items-center gap-3">
                  <strong className="text-lg" translate="no">
                    {coupon.code}
                  </strong>
                  <CouponBadge coupon={coupon} />
                </p>
                {coupon.description ? <p translate="no">{inLanguage(language, coupon.description, coupon.descriptionBn)}</p> : null}
                <p className="text-sm text-muted">
                  {[
                    coupon.minOrderAmount ? `from ${formatBdt(coupon.minOrderAmount)} on` : '',
                    coupon.validFrom ? `from ${momentText(coupon.validFrom)}` : '',
                    coupon.validTo ? `until ${momentText(coupon.validTo)}` : '',
                    coupon.maxUses ? `used ${coupon.currentUses} of ${coupon.maxUses} times` : `used ${coupon.currentUses} times`
                  ].filter(Boolean).map((part, index) => (
                    <span key={part}>
                      {index ? ', ' : ''}
                      <span>{part}</span>
                    </span>
                  ))}
                </p>
              </div>
              <p className="font-bold">
                {coupon.discountType === 'percent' ? `${coupon.discountValue}% off` : `${formatBdt(coupon.discountValue)} off`}
                {coupon.maxDiscountAmount ? <span className="block text-sm font-normal text-muted">up to {formatBdt(coupon.maxDiscountAmount)}</span> : null}
              </p>
              <button type="button" onClick={() => setEditing(coupon)} aria-label={`Edit ${coupon.code}`} className="btn-text">
                <Pencil className="h-4 w-4" aria-hidden />
                Edit
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="card mt-6 p-6 font-bold">No coupons yet.</p>
      )}
      {editing ? <CouponForm coupon={editing === 'new' ? null : editing} onSaved={() => void load()} onClose={() => setEditing(null)} /> : null}
    </>
  )
}

/** So much a coupon can take off. The backend refuses more. */
const MOST = 100_000

/** The clock of the shop in a field, and back. */
const inField = (moment?: string | null) => (moment ? shopTime(moment) : '')
const moment = (typed: string) => (typed ? new Date(`${typed}:00+06:00`).toISOString() : null)
const amount = (typed: string) => (typed ? Number(typed) : null)

function CouponForm({ coupon, onSaved, onClose }: { coupon: CouponResponse | null; onSaved: () => void; onClose: () => void }) {
  const [draft, setDraft] = useState({
    code: coupon?.code ?? '',
    description: coupon?.description ?? '',
    descriptionBn: coupon?.descriptionBn ?? '',
    discountType: coupon?.discountType ?? 'percent',
    discountValue: String(coupon?.discountValue ?? ''),
    minOrderAmount: String(coupon?.minOrderAmount ?? ''),
    maxDiscountAmount: String(coupon?.maxDiscountAmount ?? ''),
    validFrom: inField(coupon?.validFrom),
    validTo: inField(coupon?.validTo),
    maxUses: String(coupon?.maxUses ?? ''),
    maxUsesPerUser: String(coupon?.maxUsesPerUser ?? 1)
  })
  const [active, setActive] = useState(coupon?.active ?? true)
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()
  const typed = (name: keyof typeof draft) => ({ className: inputStyle, value: draft[name], onChange: (event: { target: { value: string } }) => setDraft({ ...draft, [name]: event.target.value }) })

  // One digit too many, or half of the price for everybody and for ever
  const value = Number(draft.discountValue)
  const isPercent = draft.discountType === 'percent'
  const isBig = isPercent ? value >= 50 && value <= 100 && !Number(draft.maxDiscountAmount) : value > 500 && value <= MOST
  const hasNoEnd = !draft.validTo && !draft.maxUses

  const endsTooEarly = Boolean(draft.validFrom && draft.validTo && draft.validTo <= draft.validFrom)

  function save(event: FormEvent) {
    event.preventDefault()
    if (endsTooEarly) return
    void run(async () => {
      const body = {
        code: draft.code.trim().toUpperCase(),
        description: draft.description.trim() || null,
        descriptionBn: draft.descriptionBn.trim() || null,
        discountType: draft.discountType,
        discountValue: Number(draft.discountValue),
        minOrderAmount: amount(draft.minOrderAmount),
        maxDiscountAmount: amount(draft.maxDiscountAmount),
        validFrom: moment(draft.validFrom),
        validTo: moment(draft.validTo),
        maxUses: amount(draft.maxUses),
        maxUsesPerUser: Number(draft.maxUsesPerUser) || 1,
        active,
        reason: reason.trim() || null
      }
      await apiFetch(coupon ? `/admin/coupons/${coupon.id}` : '/admin/coupons', { method: coupon ? 'PUT' : 'POST', body })
      onSaved()
      onClose()
    }, 'Saved')
  }

  return (
    <Dialog title={coupon ? `Edit ${coupon.code}` : 'Create coupon'} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <Field label="Code">
        <input {...typed('code')} className={`${inputStyle} font-bold uppercase placeholder:font-normal placeholder:normal-case`} required maxLength={64} placeholder="For example SUMMER25" />
      </Field>
      <Field label="Description (optional)">
        <input {...typed('description')} maxLength={300} />
      </Field>
      <Field label="Description in Bangla (optional)">
        <input {...typed('descriptionBn')} maxLength={300} lang="bn" />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Type">
          <select {...typed('discountType')}>
            <option value="percent">Percent</option>
            <option value="fixed">Fixed amount</option>
          </select>
        </Field>
        <Field label="Value">
          <AmountInput {...typed('discountValue')} whole={draft.discountType === 'fixed'} max={draft.discountType === 'percent' ? 100 : MOST} pieces={draft.discountType === 'percent'} />
        </Field>
        <Field label="Minimum order">
          <AmountInput {...typed('minOrderAmount')} min={0} max={1_000_000} whole required={false} />
        </Field>
        <Field label="Maximum discount">
          <AmountInput {...typed('maxDiscountAmount')} min={0} max={MOST} whole required={false} />
        </Field>
        <Field label="Maximum uses">
          <AmountInput {...typed('maxUses')} min={1} whole required={false} />
        </Field>
        <Field label="Uses per customer">
          <AmountInput {...typed('maxUsesPerUser')} min={1} whole required={false} />
        </Field>
      </div>
      <Field label="Valid from">
        <DateInput {...typed('validFrom')} className="mt-1" withTime />
      </Field>
      <Field label="Valid until" wrong={endsTooEarly ? 'The coupon has to end after it begins.' : undefined}>
        <DateInput {...typed('validTo')} className="mt-1" withTime />
      </Field>
      <label className="tap-target flex items-center gap-3 font-bold">
        <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
        Customers can use it
      </label>
      {active && isBig ? (
        <Sure key={`${draft.discountType} ${value} ${hasNoEnd}`}>
          <span>{`Yes, ${isPercent ? `${value}%` : formatBdt(value)} off each order is right.`}</span> {hasNoEnd ? <span>It has no last day and no limit of uses.</span> : null}
        </Sure>
      ) : null}
      {coupon ? <ReasonField value={reason} onChange={setReason} often={['Typing mistake', 'The offer is over']} /> : null}
    </Dialog>
  )
}
