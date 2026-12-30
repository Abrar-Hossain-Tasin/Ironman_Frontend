'use client'

import { useState, type FormEvent } from 'react'
import { OwnPassword } from '@/components/admin/own-password'
import { RolePicker, workOf, type ChosenWork } from '@/components/admin/role-picker'
import { Dialog, Field, inputStyle, ReasonField } from '@/components/ui/form'
import { PasswordField } from '@/components/ui/password-field'
import { apiFetch } from '@/lib/api'
import { useAuthStore, useRight } from '@/lib/auth-store'
import { useAction } from '@/lib/use-action'
import { localPhone } from '@/lib/utils'
import { isOfficeWork, rolesOf } from '@/lib/works'
import type { RolesResponse, UserSummary } from '@/types'

/** Only an owner gives such work, and the own password is asked for. */
const isForOwner = (work: ChosenWork, roles: RolesResponse) => work.roles.includes('owner') || isOfficeWork(workOf(work, roles), roles.work)
/** Somebody who only washes can do without a screen. */
const needsNoScreen = ({ roles, extraRights }: ChosenWork) => roles.length === 1 && roles[0] === 'washer' && !extraRights.length

type StaffFormProps = {
  person: UserSummary
  roles: RolesResponse
  onSaved: (person: UserSummary) => void
  onClose: () => void
}

/** Somebody new. Who has neither a phone number nor an email cannot sign in, that is possible for a washer. */
export function NewStaff({ roles, onSaved, onClose }: Omit<StaffFormProps, 'person'>) {
  const [draft, setDraft] = useState({ fullName: '', email: '', phone: '', password: '' })
  const [work, setWork] = useState<ChosenWork>({ roles: [], extraRights: [] })
  const [ownPassword, setOwnPassword] = useState('')
  const { busy, run } = useAction()
  const isWasher = needsNoScreen(work)
  const hasWork = work.roles.length > 0 || work.extraRights.length > 0

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const body = { ...draft, ...work, password: draft.password || null, ownPassword: isForOwner(work, roles) ? ownPassword : null }
      onSaved(await apiFetch<UserSummary>('/auth/admin/create-staff', { method: 'POST', body }))
      onClose()
    }, 'Staff account created')
  }

  return (
    <Dialog wide title="Create staff" save={busy ? 'Saving…' : 'Create'} busy={busy || !hasWork} onSubmit={save} onClose={onClose}>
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
      <RolePicker roles={roles} value={work} onChange={setWork} />
      {isForOwner(work, roles) ? <OwnPassword value={ownPassword} onChange={setOwnPassword} /> : null}
    </Dialog>
  )
}

export function EditStaff({ person, roles, onSaved, onClose }: StaffFormProps) {
  const isMe = useAuthStore((state) => state.user?.id) === person.id
  const [draft, setDraft] = useState({ fullName: person.fullName, email: person.email ?? '', phone: localPhone(person.phone), active: person.active, reason: '' })
  const isOwner = useRight('ADMIN_ACCOUNTS')
  const before = rolesOf(person).map((role) => role.key).filter((key) => key !== 'staff')
  const [work, setWork] = useState<ChosenWork>({ roles: before, extraRights: person.extraRights ?? [] })
  const [ownPassword, setOwnPassword] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onSaved(await apiFetch<UserSummary>(`/auth/admin/staff/${person.id}`, { method: 'PUT', body: { ...draft, roles: work.roles, extraRights: isOwner ? work.extraRights : null, ownPassword } }))
      onClose()
    }, 'Staff updated')
  }

  return (
    <Dialog wide title={`Edit ${person.fullName}`} save={busy ? 'Saving…' : 'Save'} busy={busy || (!work.roles.length && !work.extraRights.length)} onSubmit={save} onClose={onClose}>
      <Field label="Full name">
        <input className={inputStyle} value={draft.fullName} onChange={(event) => setDraft({ ...draft, fullName: event.target.value })} required />
      </Field>
      <Field label="Phone">
        <input className={inputStyle} inputMode="tel" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} />
      </Field>
      <Field label="Email">
        <input className={inputStyle} type="email" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} />
      </Field>
      {/* Nobody changes the own role. Only an owner, who may do everything anyway, says which work is the own one */}
      {isMe && !isOwner ? null : <RolePicker roles={roles} value={work} onChange={setWork} isMe={isMe} before={before} beforeRights={person.extraRights ?? []} />}
      <ReasonField value={draft.reason} onChange={(reason) => setDraft({ ...draft, reason })} often={['New number', 'New work', 'Stands in for somebody']} />
      {person.onlyByOwner || isForOwner(work, roles) ? <OwnPassword value={ownPassword} onChange={setOwnPassword} /> : null}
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
      {person.onlyByOwner ? <OwnPassword value={ownPassword} onChange={setOwnPassword} /> : null}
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
      {active && person.work?.includes('DELIVER') ? <p className="note-warn">The visits planned for this person go back to planning, and the office gets a message with all of them. A parcel that is with them has to come back to the shop first.</p> : null}
      <ReasonField value={reason} onChange={setReason} often={active ? ['Left the shop', 'On leave'] : ['Is back']} />
      {!active && person.onlyByOwner ? <OwnPassword value={ownPassword} onChange={setOwnPassword} /> : null}
    </Dialog>
  )
}
