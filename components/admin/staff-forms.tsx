'use client'

import { useState, type FormEvent } from 'react'
import { Dialog, Field, inputStyle, ReasonField } from '@/components/ui/form'
import { PasswordField } from '@/components/ui/password-field'
import { apiFetch } from '@/lib/api'
import { useAuthStore, useRight } from '@/lib/auth-store'
import { useAction } from '@/lib/use-action'
import { localPhone, statusLabel } from '@/lib/utils'
import type { UserRole, UserSummary } from '@/types'

const workerRoles: UserRole[] = ['delivery_man', 'shift_lead', 'stain_expert', 'ironer', 'packer', 'washer']
const adminRoles: UserRole[] = ['operations_admin', 'accounts_admin', 'owner']

const isAdmin = (role: UserRole) => adminRoles.includes(role)

type StaffFormProps = {
  person: UserSummary
  onSaved: (person: UserSummary) => void
  onClose: () => void
}

/** Somebody new. Who has neither a phone number nor an email cannot sign in, that is possible for a washer. */
export function NewStaff({ onSaved, onClose }: Omit<StaffFormProps, 'person'>) {
  const [draft, setDraft] = useState({ fullName: '', email: '', phone: '', password: '', role: 'delivery_man' as UserRole })
  const [ownPassword, setOwnPassword] = useState('')
  const { busy, run } = useAction()
  const isWasher = draft.role === 'washer'

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const body = { ...draft, password: draft.password || null, ownPassword: isAdmin(draft.role) ? ownPassword : null }
      onSaved(await apiFetch<UserSummary>('/auth/admin/create-staff', { method: 'POST', body }))
      onClose()
    }, 'Staff account created')
  }

  return (
    <Dialog title="Create staff" save={busy ? 'Saving…' : 'Create'} busy={busy} onSubmit={save} onClose={onClose}>
      <RoleField value={draft.role} onChange={(role) => setDraft({ ...draft, role })} />
      <Field label="Full name">
        <input className={inputStyle} value={draft.fullName} onChange={(event) => setDraft({ ...draft, fullName: event.target.value })} required />
      </Field>
      <Field label={isWasher ? 'Phone (optional)' : 'Phone, or an email below'}>
        <input className={inputStyle} inputMode="tel" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} />
      </Field>
      <Field label="Email (optional)">
        <input className={inputStyle} type="email" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} />
      </Field>
      <PasswordField label="Password for the first sign-in" autoComplete="new-password" value={draft.password} onChange={(event) => setDraft({ ...draft, password: event.target.value })} required={!isWasher} />
      {isWasher ? <p className="text-sm text-muted">With a phone number and password, a washer gets a personal screen. Otherwise the shift lead records the washing.</p> : null}
      {isAdmin(draft.role) ? <OwnPassword value={ownPassword} onChange={setOwnPassword} /> : null}
    </Dialog>
  )
}

export function EditStaff({ person, onSaved, onClose }: StaffFormProps) {
  const isMe = useAuthStore((state) => state.user?.id) === person.id
  const [draft, setDraft] = useState({ fullName: person.fullName, email: person.email ?? '', phone: localPhone(person.phone), role: person.role, active: person.active, reason: '' })
  const [ownPassword, setOwnPassword] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onSaved(await apiFetch<UserSummary>(`/auth/admin/staff/${person.id}`, { method: 'PUT', body: { ...draft, ownPassword } }))
      onClose()
    }, 'Staff updated')
  }

  return (
    <Dialog title={`Edit ${person.fullName}`} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <Field label="Full name">
        <input className={inputStyle} value={draft.fullName} onChange={(event) => setDraft({ ...draft, fullName: event.target.value })} required />
      </Field>
      <Field label="Phone">
        <input className={inputStyle} inputMode="tel" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} />
      </Field>
      <Field label="Email">
        <input className={inputStyle} type="email" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} />
      </Field>
      {isMe ? null : <RoleField value={draft.role} onChange={(role) => setDraft({ ...draft, role })} />}
      <ReasonField value={draft.reason} onChange={(reason) => setDraft({ ...draft, reason })} often={['New number', 'New work']} />
      {isAdmin(person.role) || isAdmin(draft.role) ? <OwnPassword value={ownPassword} onChange={setOwnPassword} /> : null}
    </Dialog>
  )
}

export function NewPassword({ person, onSaved, onClose }: StaffFormProps) {
  const [newPassword, setNewPassword] = useState('')
  const [reason, setReason] = useState('')
  const [ownPassword, setOwnPassword] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(`/auth/admin/staff/${person.id}/reset-password`, { method: 'PUT', body: { newPassword, reason, ownPassword } })
      onSaved({ ...person, passwordFromOffice: true })
      onClose()
    }, `Password reset for ${person.fullName}. Please share it securely.`)
  }

  return (
    <Dialog title={`New password for ${person.fullName}`} save={busy ? 'Saving…' : 'Set password'} busy={busy} onSubmit={save} onClose={onClose}>
      <p className="text-sm text-muted">
        This signs {person.fullName} out of every device, including lost ones. Give {person.fullName} the new password in person or by phone. It can be changed later under “My account”.
      </p>
      <PasswordField label="New password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
      <ReasonField value={reason} onChange={setReason} often={['Forgot it', 'Phone lost or stolen']} />
      {isAdmin(person.role) ? <OwnPassword value={ownPassword} onChange={setOwnPassword} /> : null}
    </Dialog>
  )
}

export function SwitchStaff({ person, onSaved, onClose }: StaffFormProps) {
  const [reason, setReason] = useState('')
  const [ownPassword, setOwnPassword] = useState('')
  const { busy, run } = useAction()
  const { active, fullName } = person

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onSaved(await apiFetch<UserSummary>(`/auth/admin/staff/${person.id}/${active ? 'deactivate' : 'activate'}`, { method: 'PUT', body: { reason, ownPassword } }))
      onClose()
    }, active ? `${fullName} has been deactivated and signed out everywhere` : `${fullName} can sign in again`)
  }

  return (
    <Dialog title={`Switch ${active ? 'off' : 'on'} ${fullName}`} save={active ? 'Switch off' : 'Switch on'} busy={busy} onSubmit={save} onClose={onClose}>
      <p className="text-sm text-muted">{active ? 'This person will be signed out of every device immediately. Their work and history are kept.' : 'This person can sign in again with the same password.'}</p>
      {active && person.role === 'delivery_man' ? <p className="note-warn">The visits planned for this person go back to planning, and the office gets a message with all of them. A parcel that is with them has to come back to the shop first.</p> : null}
      <ReasonField value={reason} onChange={setReason} often={active ? ['Left the shop', 'On leave'] : ['Is back']} />
      {!active && isAdmin(person.role) ? <OwnPassword value={ownPassword} onChange={setOwnPassword} /> : null}
    </Dialog>
  )
}

function RoleField({ value, onChange }: { value: UserRole; onChange: (role: UserRole) => void }) {
  const roles = useRight('ADMIN_ACCOUNTS') ? [...workerRoles, ...adminRoles] : workerRoles
  return (
    <Field label="Role">
      <select className={inputStyle} value={value} onChange={(event) => onChange(event.target.value as UserRole)}>
        {roles.map((role) => (
          <option key={role} value={role}>
            {statusLabel(role)}
          </option>
        ))}
      </select>
    </Field>
  )
}

function OwnPassword({ value, onChange }: { value: string; onChange: (password: string) => void }) {
  return <PasswordField label="Your own password (required for an admin account)" autoComplete="current-password" value={value} onChange={(event) => onChange(event.target.value)} required />
}
