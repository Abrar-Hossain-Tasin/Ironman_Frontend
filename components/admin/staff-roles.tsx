'use client'

import { useState, type FormEvent } from 'react'
import { Copy, Pencil, Plus } from 'lucide-react'
import { OwnPassword } from '@/components/admin/own-password'
import { RiskNote, WorkPicker, WorkText } from '@/components/admin/work-picker'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { OneRole } from '@/components/ui/role-names'
import { StatusBadge } from '@/components/ui/status-badge'
import { Switch } from '@/components/ui/switch'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { statusLabel } from '@/lib/utils'
import { isOfficeWork, withWhatItBrings } from '@/lib/works'
import type { RolesResponse, WorkRole } from '@/types'

type StaffRolesProps = { roles: RolesResponse; onSaved: (roles: RolesResponse) => void }

/** For the owner: every role with its work. A change counts at once for everybody who has the role. */
export function StaffRoles({ roles, onSaved }: StaffRolesProps) {
  const [open, setOpen] = useState<{ role?: WorkRole; like?: WorkRole } | null>(null)
  return (
    <>
      <p className="max-w-3xl text-muted">A role says what somebody may do. Change what is ticked, or make a role of your own. One person can have several roles, on the page “People”.</p>
      <button type="button" onClick={() => setOpen({})} className={`${mainButton} mt-4`}>
        <Plus className="h-5 w-5" aria-hidden />
        New role
      </button>
      <ul className="mt-6 grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {roles.roles.map((role) => (
          <li key={role.id} className="card flex flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="heading break-words">
                  <OneRole role={role} />
                </h2>
                <p className="text-sm text-muted">{role.standard ? (isChanged(role) ? 'Comes with the system, changed by you' : 'Comes with the system') : 'Made by you'}</p>
              </div>
              {role.active ? null : <StatusBadge status="switched_off" />}
            </div>
            <div className="mt-3">
              <WorkText work={role.work} />
            </div>
            <p className="mb-2 mt-3 text-sm">
              {role.people.length ? (
                <>
                  <span className="text-muted">Who has it:</span> <span translate="no">{role.people.join(', ')}</span>
                </>
              ) : (
                <span className="text-muted">Nobody has this role now.</span>
              )}
            </p>
            <div className="mt-auto flex flex-wrap gap-x-5 pt-2">
              <button type="button" onClick={() => setOpen({ role })} className="btn-text">
                <Pencil className="h-4 w-4" aria-hidden />
                Change
              </button>
              <button type="button" onClick={() => setOpen({ like: role })} className="btn-text">
                <Copy className="h-4 w-4" aria-hidden />
                New role like this
              </button>
            </div>
          </li>
        ))}
      </ul>
      {open ? <RoleForm {...open} roles={roles} onSaved={onSaved} onClose={() => setOpen(null)} /> : null}
    </>
  )
}

const isSame = (one: string[], other: string[]) => one.length === other.length && one.every((right) => other.includes(right))
const isChanged = (role: WorkRole) => role.standard !== null && !isSame(role.work, role.standard)

type RoleFormProps = StaffRolesProps & { role?: WorkRole; /** A new role begins with the ticks of this one. */ like?: WorkRole; onClose: () => void }

function RoleForm({ role, like, roles, onSaved, onClose }: RoleFormProps) {
  const [name, setName] = useState(role?.name ?? '')
  const [ticked, setTicked] = useState(role?.work ?? like?.work ?? [])
  const [active, setActive] = useState(role?.active ?? true)
  const [reason, setReason] = useState('')
  const [ownPassword, setOwnPassword] = useState('')
  const { busy, run } = useAction()

  const work = withWhatItBrings(ticked, roles.work)
  const before = role?.work ?? []
  const needsPassword = isOfficeWork(work.filter((right) => !before.includes(right)), roles.work)
  const isOwn = !role?.standard
  const title = role ? 'Change a role' : 'New role'

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const body = { name: isOwn ? name.trim() : null, work, active, reason: reason.trim() || null, ownPassword: needsPassword ? ownPassword : null }
      onSaved(await apiFetch<RolesResponse>(role ? `/admin/roles/${role.id}` : '/admin/roles', { method: role ? 'PUT' : 'POST', body }))
      onClose()
    }, role ? 'Saved. It counts at once' : 'The role is there. Now give it to somebody')
  }

  return (
    <Dialog wide title={title} save={busy ? 'Saving…' : role ? 'Save' : 'Create the role'} busy={busy || !work.length} whyNot={work.length ? undefined : 'Tick at least one kind of work.'} onSubmit={save} onClose={onClose}>
      {isOwn ? (
        <Field label="Name of the role, for example “Night guard”">
          <input className={inputStyle} value={name} maxLength={40} onChange={(event) => setName(event.target.value)} required />
        </Field>
      ) : (
        <p className="text-lg font-bold">{statusLabel(role!.key)}</p>
      )}
      {role?.people.length ? (
        <p className="well px-4 py-3 text-sm">
          The change counts at once for: <strong translate="no">{role.people.join(', ')}</strong>
        </p>
      ) : null}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">What may somebody with this role do?</h3>
          {role?.standard && !isSame(work, role.standard) ? (
            <button type="button" onClick={() => setTicked(role.standard ?? [])} className={plainButton}>
              As it came
            </button>
          ) : null}
        </div>
        <WorkPicker key={role?.id ?? like?.id ?? 'new'} work={roles.work} ticked={ticked} onChange={setTicked} />
        <p className="mt-2 text-sm text-muted">Everybody sees the own account and the own pay anyway. Only an owner changes roles and makes admins.</p>
      </div>
      <RiskNote work={work} />
      {role ? (
        <Switch label="This role can be given to people" on={active} onChange={setActive}>
          {active ? 'Switch it off if the shop does not need it.' : 'It is not offered any more. That works only if nobody has it.'}
        </Switch>
      ) : null}
      {role ? <ReasonField value={reason} onChange={setReason} often={['Other work now', 'We are a small team']} /> : null}
      {needsPassword ? <OwnPassword value={ownPassword} onChange={setOwnPassword} /> : null}
    </Dialog>
  )
}
