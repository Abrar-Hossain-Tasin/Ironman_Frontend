import { Fragment } from 'react'
import { rolesOf } from '@/lib/works'
import { statusLabel } from '@/lib/utils'
import type { RoleName, UserSummary } from '@/types'

/** The owner wrote the name of an own role, so it stays as it is in every language. */
export function OneRole({ role }: { role: RoleName }) {
  return role.name ? <span translate="no">{role.name}</span> : <span>{statusLabel(role.key)}</span>
}

/** All roles of a person, in one line. */
export function RoleNames({ person }: { person: Pick<UserSummary, 'role' | 'roles'> }) {
  return rolesOf(person).map((role, index) => (
    <Fragment key={role.key}>
      {index ? ', ' : null}
      <OneRole role={role} />
    </Fragment>
  ))
}
