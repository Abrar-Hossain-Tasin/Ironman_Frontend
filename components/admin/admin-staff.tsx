'use client'

import { FormEvent, useEffect, useState, type ReactNode } from 'react'
import { History, KeyRound, Pencil, Power, PowerOff, Star } from 'lucide-react'
import { toast } from 'sonner'
import { AccountHistory } from '@/components/admin/account-history'
import { Modal } from '@/components/ui/modal'
import { PasswordField } from '@/components/ui/password-field'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/ui/status-badge'
import { apiFetch, ApiError } from '@/lib/api'
import { useAuthStore, useRight } from '@/lib/auth-store'
import { localPhone, statusLabel } from '@/lib/utils'
import type { ReviewResponse, UserRole, UserSummary } from '@/types'

const WORKER_ROLES: UserRole[] = ['delivery_man', 'shift_lead', 'stain_expert', 'ironer', 'packer', 'washer']
const ADMIN_ROLES: UserRole[] = ['operations_admin', 'accounts_admin', 'owner']

const inputStyle = 'tap-target mt-1 w-full rounded-lg border border-ironman-navy-100 bg-ironman-navy-50 px-3 py-2 focus-ring'
const labelStyle = 'text-xs font-medium uppercase tracking-wide text-gray-500'
const actionStyle = 'focus-ring inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold'

const isAdmin = (role: UserRole) => ADMIN_ROLES.includes(role)

type StaffDraft = {
  fullName: string
  email: string
  phone: string
  role: UserRole
  active: boolean
  reason: string
}

export function AdminStaff() {
  const token = useAuthStore((state) => state.accessToken)
  const myId = useAuthStore((state) => state.user?.id)
  const roles = useRight('ADMIN_ACCOUNTS') ? [...WORKER_ROLES, ...ADMIN_ROLES] : WORKER_ROLES
  const seesHistory = useRight('ACCOUNT_HISTORY')
  const [staff, setStaff] = useState<UserSummary[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<UserSummary | null>(null)
  const [reviews, setReviews] = useState<ReviewResponse[]>([])
  const [rating, setRating] = useState<number | null>(null)
  const [reviewLoading, setReviewLoading] = useState(false)

  const [editing, setEditing] = useState<UserSummary | null>(null)
  const [draft, setDraft] = useState<StaffDraft | null>(null)
  const [savingEdit, setSavingEdit] = useState(false)

  const [resetTarget, setResetTarget] = useState<UserSummary | null>(null)
  const [resetPassword, setResetPassword] = useState('')
  const [resetSaving, setResetSaving] = useState(false)

  const [switchTarget, setSwitchTarget] = useState<UserSummary | null>(null)
  const [historyOf, setHistoryOf] = useState<UserSummary | null>(null)
  const [reason, setReason] = useState('')
  const [ownPassword, setOwnPassword] = useState('') // the account of an admin needs it
  const [newRole, setNewRole] = useState<UserRole>('delivery_man')

  async function load() {
    if (!token) return
    try {
      setStaff(await apiFetch<UserSummary[]>('/admin/staff', { token }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load staff')
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  useEffect(() => {
    if (message) toast.success(message)
  }, [message])

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  useEffect(() => {
    if (!token || !selected) {
      setReviews([])
      setRating(null)
      return
    }
    let cancelled = false
    setReviewLoading(true)
    Promise.all([
      apiFetch<ReviewResponse[]>(`/admin/staff/${selected.id}/reviews`, { token }),
      apiFetch<number | null>(`/admin/staff/${selected.id}/rating`, { token }).catch(() => null)
    ])
      .then(([list, avg]) => {
        if (cancelled) return
        setReviews(list)
        setRating(avg)
      })
      .finally(() => {
        if (!cancelled) setReviewLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [token, selected])

  function flashMessage(text: string) {
    setMessage(text)
    setError(null)
    window.setTimeout(() => setMessage((current) => (current === text ? null : current)), 3500)
  }

  async function createStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return
    const formElement = event.currentTarget // gone after the first "await"
    const form = new FormData(formElement)
    setError(null)
    try {
      await apiFetch<UserSummary>('/auth/admin/create-staff', {
        method: 'POST',
        token,
        body: {
          fullName: String(form.get('fullName') ?? ''),
          email: String(form.get('email') ?? ''),
          phone: String(form.get('phone') ?? ''),
          password: form.get('password') ? String(form.get('password')) : null,
          role: newRole,
          ownPassword: form.get('ownPassword')
        }
      })
      flashMessage('Staff account created')
      formElement.reset()
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.detail || err.message : err instanceof Error ? err.message : 'Could not create staff')
    }
  }

  function openEdit(person: UserSummary) {
    setEditing(person)
    setDraft({
      fullName: person.fullName,
      email: person.email ?? '',
      phone: localPhone(person.phone),
      role: person.role,
      active: person.active,
      reason: ''
    })
    setOwnPassword('')
    setError(null)
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token || !editing || !draft) return
    setSavingEdit(true)
    setError(null)
    try {
      const updated = await apiFetch<UserSummary>(`/auth/admin/staff/${editing.id}`, {
        method: 'PUT',
        token,
        body: { ...draft, ownPassword }
      })
      setStaff((current) => current.map((row) => (row.id === updated.id ? updated : row)))
      setEditing(null)
      setDraft(null)
      flashMessage('Staff updated')
    } catch (err) {
      setError(err instanceof ApiError ? err.detail || err.message : err instanceof Error ? err.message : 'Could not update staff')
    } finally {
      setSavingEdit(false)
    }
  }

  async function switchAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token || !switchTarget) return
    const { id, fullName, active } = switchTarget
    setError(null)
    try {
      const updated = await apiFetch<UserSummary>(`/auth/admin/staff/${id}/${active ? 'deactivate' : 'activate'}`, {
        method: 'PUT',
        token,
        body: { reason, ownPassword }
      })
      setStaff((current) => current.map((row) => (row.id === updated.id ? updated : row)))
      setSwitchTarget(null)
      flashMessage(active ? `${fullName} is switched off, and signed out everywhere` : `${fullName} can sign in again`)
    } catch (err) {
      setError(err instanceof ApiError ? err.detail || err.message : err instanceof Error ? err.message : 'Could not change the account')
    }
  }

  function openReset(person: UserSummary) {
    setResetTarget(person)
    setResetPassword('')
    setReason('')
    setOwnPassword('')
    setError(null)
  }

  async function submitReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token || !resetTarget) return
    if (resetPassword.length < 8) {
      setError('New password must be at least 8 characters.')
      return
    }
    setResetSaving(true)
    setError(null)
    try {
      await apiFetch(`/auth/admin/staff/${resetTarget.id}/reset-password`, {
        method: 'PUT',
        token,
        body: { newPassword: resetPassword, reason, ownPassword }
      })
      flashMessage(`Password reset for ${resetTarget.fullName}. Share securely.`)
      setResetTarget(null)
      setResetPassword('')
    } catch (err) {
      setError(err instanceof ApiError ? err.detail || err.message : err instanceof Error ? err.message : 'Could not reset password')
    } finally {
      setResetSaving(false)
    }
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <a href="#create-staff" className="tap-target flex items-center justify-center rounded-lg bg-ironman-red px-4 py-2 font-semibold text-white lg:hidden">
            Create staff
          </a>
          <div className="grid gap-4 md:grid-cols-2">
            {staff.map((person) => (
              <article
                key={person.id}
                className={`rounded-lg border bg-white p-5 shadow-soft ${
                  person.active ? 'border-ironman-navy-100' : 'border-gray-200 opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-ironman-navy">{person.fullName}</h2>
                    <p className="mt-1 text-sm text-gray-600">{statusLabel(person.role)}</p>
                    <p className="mt-1 text-sm text-gray-600">{localPhone(person.phone)}</p>
                    <p className="break-all text-xs text-gray-500">{person.email}</p>
                    {person.role === 'washer' ? <p className="text-xs text-gray-500">No screen, so no password</p> : null}
                  </div>
                  <StatusBadge status={person.active ? 'active' : 'switched_off'} />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(person)}
                    className={`${actionStyle} text-ironman-navy hover:bg-ironman-navy-50`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
                  </button>
                  {person.role !== 'washer' ? (
                    <button
                      type="button"
                      onClick={() => openReset(person)}
                      className={`${actionStyle} text-ironman-navy hover:bg-ironman-navy-50`}
                    >
                      <KeyRound className="h-3.5 w-3.5" aria-hidden /> Reset password
                    </button>
                  ) : null}
                  {seesHistory ? (
                    <button
                      type="button"
                      onClick={() => setHistoryOf(person)}
                      className={`${actionStyle} text-ironman-navy hover:bg-ironman-navy-50`}
                    >
                      <History className="h-3.5 w-3.5" aria-hidden /> History
                    </button>
                  ) : null}
                  {person.id !== myId ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSwitchTarget(person)
                        setReason('')
                        setOwnPassword('')
                      }}
                      className={`${actionStyle} ${
                        person.active
                          ? 'text-ironman-red hover:bg-ironman-red-50'
                          : 'text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      {person.active ? (
                        <>
                          <PowerOff className="h-3.5 w-3.5" aria-hidden /> Switch off
                        </>
                      ) : (
                        <>
                          <Power className="h-3.5 w-3.5" aria-hidden /> Switch on
                        </>
                      )}
                    </button>
                  ) : null}
                  {person.role === 'delivery_man' ? (
                    <button
                      type="button"
                      onClick={() => setSelected((current) => (current?.id === person.id ? null : person))}
                      className={`${actionStyle} text-ironman-red hover:bg-ironman-red-50`}
                    >
                      <Star className="h-3.5 w-3.5" aria-hidden />
                      {selected?.id === person.id ? 'Hide reviews' : 'Reviews'}
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>

          {selected ? (
            <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft">
              <header className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-ironman-navy">Reviews — {selected.fullName}</h3>
                  <p className="text-xs text-gray-500">
                    {reviews.length} review{reviews.length === 1 ? '' : 's'}
                  </p>
                </div>
                {rating != null ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-3 py-1 text-sm font-bold text-amber-800">
                    <Star className="h-4 w-4" aria-hidden />
                    {rating.toFixed(2)} / 5
                  </span>
                ) : null}
              </header>

              {reviewLoading ? (
                <div className="mt-4 space-y-3">
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ) : reviews.length === 0 ? (
                <p className="mt-3 text-sm text-gray-500">No reviews yet.</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {reviews.map((review) => (
                    <li key={review.id} className="rounded-lg border border-ironman-navy-100 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-ironman-navy">{review.customerName}</p>
                        <span className="text-xs text-gray-500">{new Date(review.createdAt).toLocaleString()}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-gray-600">
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                          <Star className="h-4 w-4" aria-hidden />
                          {review.overallRating} / 5
                        </span>
                        {review.serviceRating ? <span>Service {review.serviceRating}/5</span> : null}
                        {review.deliveryRating ? <span>Delivery {review.deliveryRating}/5</span> : null}
                      </div>
                      {review.comment ? <p className="mt-2 text-sm text-gray-700">{review.comment}</p> : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}
        </div>

        <form id="create-staff" className="h-fit scroll-mt-4 rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft" onSubmit={createStaff}>
          <h2 className="text-xl font-bold text-ironman-navy">Create staff</h2>
          <div className="mt-4 space-y-3">
            <Field label="Role">
              <select className={inputStyle} value={newRole} onChange={(e) => setNewRole(e.target.value as UserRole)}>
                <RoleOptions roles={roles} />
              </select>
            </Field>
            <Field label="Full name">
              <input name="fullName" className={inputStyle} required />
            </Field>
            <Field label={newRole === 'washer' ? 'Phone (optional)' : 'Phone, or an email below'}>
              <input name="phone" className={inputStyle} inputMode="tel" />
            </Field>
            <Field label="Email (optional)">
              <input name="email" className={inputStyle} type="email" />
            </Field>
            {newRole === 'washer' ? (
              <p className="text-sm text-gray-600">A washer has no screen, so there is no password.</p>
            ) : (
              <PasswordField label="Password for the first sign-in" name="password" className={inputStyle} autoComplete="new-password" minLength={8} required />
            )}
            {isAdmin(newRole) ? (
              <PasswordField label="Your own password, it is an admin’s account" name="ownPassword" className={inputStyle} autoComplete="current-password" required />
            ) : null}
          </div>
          <button className="tap-target mt-4 w-full rounded-lg bg-ironman-red px-4 py-2 font-semibold text-white" type="submit">
            Create
          </button>
        </form>
      </div>

      {editing && draft ? (
        <Dialog title={`Edit ${editing.fullName}`} save={savingEdit ? 'Saving…' : 'Save'} busy={savingEdit} onSubmit={saveEdit} onClose={() => setEditing(null)}>
          <Field label="Full name">
            <input className={inputStyle} value={draft.fullName} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} required />
          </Field>
          <Field label="Phone">
            <input className={inputStyle} inputMode="tel" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
          </Field>
          <Field label="Email">
            <input className={inputStyle} type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
          </Field>
          {editing.id !== myId ? (
            <Field label="Role">
              <select className={inputStyle} value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value as UserRole })}>
                <RoleOptions roles={roles} />
              </select>
            </Field>
          ) : null}
          <ReasonField value={draft.reason} onChange={(next) => setDraft({ ...draft, reason: next })} often={['New number', 'New work']} />
          {isAdmin(editing.role) || isAdmin(draft.role) ? <OwnPassword value={ownPassword} onChange={setOwnPassword} /> : null}
        </Dialog>
      ) : null}

      {resetTarget ? (
        <Dialog
          title={`New password for ${resetTarget.fullName}`}
          save={resetSaving ? 'Saving…' : 'Set password'}
          busy={resetSaving}
          onSubmit={submitReset}
          onClose={() => setResetTarget(null)}
        >
          <p className="text-sm text-gray-600">
            This signs out every phone and computer of {resetTarget.fullName}, also a lost one. Tell {resetTarget.fullName} the new
            password in person or by phone. It can be changed under “My account”.
          </p>
          <PasswordField
            label="New password"
            className={inputStyle}
            autoComplete="new-password"
            minLength={8}
            value={resetPassword}
            onChange={(e) => setResetPassword(e.target.value)}
            required
          />
          <ReasonField value={reason} onChange={setReason} often={['Forgot it', 'Phone lost or stolen']} />
          {isAdmin(resetTarget.role) ? <OwnPassword value={ownPassword} onChange={setOwnPassword} /> : null}
        </Dialog>
      ) : null}

      {switchTarget ? (
        <Dialog
          title={`Switch ${switchTarget.active ? 'off' : 'on'} ${switchTarget.fullName}`}
          save={switchTarget.active ? 'Switch off' : 'Switch on'}
          onSubmit={switchAccount}
          onClose={() => setSwitchTarget(null)}
        >
          <p className="text-sm text-gray-600">
            {switchTarget.active
              ? 'Every phone and computer of this person stops at once. The work and the history stay.'
              : 'This person can sign in again with the same password.'}
          </p>
          <ReasonField value={reason} onChange={setReason} often={switchTarget.active ? ['Left the shop', 'On leave'] : ['Is back']} />
          {!switchTarget.active && isAdmin(switchTarget.role) ? <OwnPassword value={ownPassword} onChange={setOwnPassword} /> : null}
        </Dialog>
      ) : null}

      {historyOf ? <AccountHistory person={historyOf} onClose={() => setHistoryOf(null)} /> : null}
    </>
  )
}

function RoleOptions({ roles }: { roles: UserRole[] }) {
  return roles.map((role) => (
    <option key={role} value={role}>
      {statusLabel(role)}
    </option>
  ))
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={labelStyle}>{label}</span>
      {children}
    </label>
  )
}

/** @param often what people type most of the time, one tap is enough */
function ReasonField({ value, onChange, often }: { value: string; onChange: (reason: string) => void; often: string[] }) {
  return (
    <div>
      <Field label="Reason, the owner reads it in the history">
        <input className={inputStyle} value={value} onChange={(e) => onChange(e.target.value)} required />
      </Field>
      <div className="mt-2 flex flex-wrap gap-2">
        {often.map((text) => (
          <button
            key={text}
            type="button"
            onClick={() => onChange(text)}
            className="focus-ring rounded-full border border-ironman-navy-100 px-3 py-2 text-sm text-ironman-navy hover:bg-ironman-navy-50"
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

function OwnPassword({ value, onChange }: { value: string; onChange: (password: string) => void }) {
  return (
    <PasswordField
      label="Your own password, it is an admin’s account"
      className={inputStyle}
      autoComplete="current-password"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required
    />
  )
}

type DialogProps = {
  title: string
  save: string
  busy?: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
  children: ReactNode
}

function Dialog({ title, save, busy = false, onSubmit, onClose, children }: DialogProps) {
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-3">
        {children}
        <div className="flex items-center justify-end gap-2 border-t border-ironman-navy-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="tap-target rounded-lg border border-ironman-navy-100 bg-white px-4 py-2 text-sm font-semibold text-ironman-navy"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="tap-target rounded-lg bg-ironman-red px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {save}
          </button>
        </div>
      </form>
    </Modal>
  )
}
