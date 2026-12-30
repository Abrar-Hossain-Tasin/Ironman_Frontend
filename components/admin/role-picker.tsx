'use client'

import { RiskNote, WorkPicker } from '@/components/admin/work-picker'
import { OneRole } from '@/components/ui/role-names'
import { useRight } from '@/lib/auth-store'
import { withWhatItBrings, workWords } from '@/lib/works'
import type { Right, RolesResponse } from '@/types'

export type ChosenWork = { roles: string[]; extraRights: Right[] }

type RolePickerProps = {
  roles: RolesResponse
  value: ChosenWork
  onChange: (value: ChosenWork) => void
  /** The own account of an owner: the owner stays one, and says which work is really the own one. */
  isMe?: boolean
  /** What this person had before the change. A role that is switched off stays with who has it. */
  before?: string[]
  beforeRights?: Right[]
}

/** All work that a person has with these ticks. */
export function workOf({ roles: keys, extraRights }: ChosenWork, { roles, work }: RolesResponse) {
  return withWhatItBrings([...roles.filter((role) => keys.includes(role.key)).flatMap((role) => role.work), ...extraRights], work)
}

/** One person can have several roles. The owner can also give single work beside them. */
export function RolePicker({ roles, value, onChange, isMe = false, before = [], beforeRights = [] }: RolePickerProps) {
  const isOwner = useRight('ADMIN_ACCOUNTS')
  const offered = roles.roles.filter((role) => (role.active || before.includes(role.key)) && (isOwner || !role.onlyByOwner))
  const willOwn = value.roles.includes('owner')
  const fromRoles = workOf({ roles: value.roles, extraRights: [] }, roles)
  // Never without a word: the visits go away from this person in the same moment
  const stopsDelivering = !willOwn && workOf({ roles: before, extraRights: beforeRights }, roles).includes('DELIVER') && !workOf(value, roles).includes('DELIVER')
  const toggle = (key: string, on: boolean) => onChange({ ...value, roles: on ? [...value.roles, key] : value.roles.filter((one) => one !== key) })

  return (
    <>
      <fieldset>
        <legend className="label">Roles (one or more)</legend>
        <ul className="well divide-y divide-line px-4">
          {isOwner ? (
            <li>
              <RoleTick checked={willOwn} disabled={isMe} onChange={(on) => toggle('owner', on)} name={<span>Owner</span>} says="May do everything, also change roles and make admins" />
            </li>
          ) : null}
          {offered.map((role) => (
            <li key={role.id}>
              <RoleTick checked={value.roles.includes(role.key)} onChange={(on) => toggle(role.key, on)} name={<OneRole role={role} />} work={role.work} />
            </li>
          ))}
        </ul>
        {value.roles.length || value.extraRights.length ? null : <p className="mt-2 text-sm font-bold text-warn">Tick at least one role.</p>}
        {willOwn ? <p className="mt-2 text-sm text-muted">An owner may do everything anyway. Tick the work that the owner really does: then visits and ironing can be given to the owner too, and the menu shows them.</p> : null}
      </fieldset>
      {isOwner && !willOwn ? (
        <div>
          <h3 className="font-bold">Work only for this person</h3>
          <p className="mb-2 text-sm text-muted">Beside the roles, for example if somebody stands in for another one.</p>
          <WorkPicker work={roles.work} ticked={value.extraRights} fromRoles={fromRoles} onChange={(extraRights) => onChange({ ...value, extraRights })} />
        </div>
      ) : null}
      {stopsDelivering ? <p className="note-bad font-bold">This person will not deliver any more. All open visits are taken away at once and wait for another delivery man. Please assign them on the page “Plan visits”.</p> : null}
      {willOwn ? null : <RiskNote work={workOf(value, roles)} />}
    </>
  )
}

type RoleTickProps = { checked: boolean; disabled?: boolean; onChange: (on: boolean) => void; name: React.ReactNode; says?: string; work?: Right[] }

function RoleTick({ checked, disabled, onChange, name, says, work = [] }: RoleTickProps) {
  return (
    <label className="flex min-h-11 items-start gap-3 py-2.5">
      <input type="checkbox" className="mt-0.5" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <span className="min-w-0">
        <span className="block font-bold">{name}</span>
        <span className="block text-sm text-muted">
          {says ?? work.slice(0, 4).map((right, index) => (
            <span key={right}>
              {index ? ' · ' : null}
              <span>{workWords[right]?.name ?? right}</span>
            </span>
          ))}
          {work.length > 4 ? (
            <>
              {' · '}
              <span>{work.length - 4} more</span>
            </>
          ) : null}
        </span>
      </span>
    </label>
  )
}
