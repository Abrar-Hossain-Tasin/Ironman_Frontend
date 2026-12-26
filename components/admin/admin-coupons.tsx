'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { Dialog, Field, inputStyle, mainButton } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
import type { CouponResponse } from '@/types'

export function AdminCoupons() {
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

  if (!coupons) return error ? <p className="note-bad font-bold">{error}</p> : <TableSkeleton rows={6} />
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
                  <StatusBadge status={coupon.active ? 'active' : 'switched_off'} />
                </p>
                {coupon.description ? <p translate="no">{coupon.description}</p> : null}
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

/** The clock of the shop in a field, and back. */
const inField = (moment?: string | null) => (moment ? new Date(new Date(moment).getTime() + 6 * 3_600_000).toISOString().slice(0, 16) : '')
const moment = (typed: string) => (typed ? new Date(`${typed}:00+06:00`).toISOString() : null)
const amount = (typed: string) => (typed ? Number(typed) : null)

function CouponForm({ coupon, onSaved, onClose }: { coupon: CouponResponse | null; onSaved: () => void; onClose: () => void }) {
  const [draft, setDraft] = useState({
    code: coupon?.code ?? '',
    description: coupon?.description ?? '',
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
  const { busy, run } = useAction()
  const typed = (name: keyof typeof draft) => ({ className: inputStyle, value: draft[name], onChange: (event: { target: { value: string } }) => setDraft({ ...draft, [name]: event.target.value }) })
  const number = { type: 'number', inputMode: 'decimal', min: 0 } as const

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const body = {
        code: draft.code.trim().toUpperCase(),
        description: draft.description.trim() || null,
        discountType: draft.discountType,
        discountValue: Number(draft.discountValue),
        minOrderAmount: amount(draft.minOrderAmount),
        maxDiscountAmount: amount(draft.maxDiscountAmount),
        validFrom: moment(draft.validFrom),
        validTo: moment(draft.validTo),
        maxUses: amount(draft.maxUses),
        maxUsesPerUser: Number(draft.maxUsesPerUser) || 1,
        active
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
        <input {...typed('description')} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Type">
          <select {...typed('discountType')}>
            <option value="percent">Percent</option>
            <option value="fixed">Fixed amount</option>
          </select>
        </Field>
        <Field label="Value">
          <input {...typed('discountValue')} {...number} min={0.01} step="0.01" required />
        </Field>
        <Field label="Minimum order">
          <input {...typed('minOrderAmount')} {...number} />
        </Field>
        <Field label="Maximum discount">
          <input {...typed('maxDiscountAmount')} {...number} />
        </Field>
        <Field label="Maximum uses">
          <input {...typed('maxUses')} {...number} min={1} />
        </Field>
        <Field label="Uses per customer">
          <input {...typed('maxUsesPerUser')} {...number} min={1} />
        </Field>
      </div>
      <Field label="Valid from">
        <input {...typed('validFrom')} type="datetime-local" />
      </Field>
      <Field label="Valid until">
        <input {...typed('validTo')} type="datetime-local" />
      </Field>
      <label className="tap-target flex items-center gap-3 font-bold">
        <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
        Customers can use it
      </label>
    </Dialog>
  )
}
