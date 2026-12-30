'use client'

import { useCallback, useEffect, useState } from 'react'
import { History, KeyRound, Pencil, Power, PowerOff, Star, UserPlus } from 'lucide-react'
import { AccountHistory } from '@/components/admin/account-history'
import { EditStaff, NewPassword, NewStaff, SwitchStaff } from '@/components/admin/staff-forms'
import { StaffReviews } from '@/components/admin/staff-reviews'
import { StaffRoles } from '@/components/admin/staff-roles'
import { mainButton, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { RoleNames } from '@/components/ui/role-names'
import { TableSkeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { useAuthStore, useRight } from '@/lib/auth-store'
import { cn, localPhone } from '@/lib/utils'
import { workOfNobody, workWords } from '@/lib/works'
import type { RolesResponse, UserSummary } from '@/types'

const boxes = { edit: EditStaff, password: NewPassword, switch: SwitchStaff, history: AccountHistory, reviews: StaffReviews }

export function AdminStaff() {
  const myId = useAuthStore((state) => state.user?.id)
  const seesHistory = useRight('ACCOUNT_HISTORY')
  const changesRoles = useRight('ADMIN_ACCOUNTS')
  const [page, setPage] = useState<'people' | 'roles'>('people')
  const [staff, setStaff] = useState<UserSummary[] | null>(null)
  const [roles, setRoles] = useState<RolesResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [open, setOpen] = useState<{ box: keyof typeof boxes; person: UserSummary } | null>(null)
  const Box = open ? boxes[open.box] : null

  const load = useCallback(async () => {
    try {
      const [people, all] = await Promise.all([apiFetch<UserSummary[]>('/admin/staff'), apiFetch<RolesResponse>('/admin/roles')])
      setStaff(people)
      setRoles(all)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The staff list could not be loaded.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  // The other list changes too: who has which role, and what everybody may do
  const put = (person: UserSummary) => {
    setStaff((now) => (now?.some((one) => one.id === person.id) ? now.map((one) => (one.id === person.id ? person : one)) : [...(now ?? []), person]))
    if (person.id === myId) void useAuthStore.getState().bootstrapSession()
    void load()
  }
  const putRoles = (all: RolesResponse) => {
    setRoles(all)
    void useAuthStore.getState().bootstrapSession()
    void load()
  }

  if (!staff || !roles) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={8} />
  const nobody = changesRoles ? workOfNobody(staff) : []
  const me = staff.find((person) => person.id === myId)

  return (
    <>
      {changesRoles ? (
        <div className="mb-6 flex flex-wrap gap-2.5" role="group" aria-label="Staff">
          <button type="button" aria-pressed={page === 'people'} onClick={() => setPage('people')} className={plainButton}>
            People
          </button>
          <button type="button" aria-pressed={page === 'roles'} onClick={() => setPage('roles')} className={plainButton}>
            Roles and work
          </button>
        </div>
      ) : null}
      {page === 'roles' ? <StaffRoles roles={roles} onSaved={putRoles} /> : null}
      <div hidden={page !== 'people'}>
        {nobody.length ? (
          <div className="note-warn mb-6">
            <p className="font-bold">Nobody has this work now</p>
            <ul className="mt-1 list-disc pl-5">
              {nobody.map((right) => (
                <li key={right}>{workWords[right]?.name}</li>
              ))}
            </ul>
            <p className="mt-2 text-sm">Until somebody has it, the owner gets the messages about it. Give it to somebody with “Edit”, or do it yourself.</p>
            {me ? (
              <button type="button" onClick={() => setOpen({ box: 'edit', person: me })} className={`${plainButton} mt-3`}>
                I do it myself
              </button>
            ) : null}
          </div>
        ) : null}
        <button type="button" onClick={() => setIsNew(true)} className={mainButton}>
          <UserPlus className="h-5 w-5" aria-hidden />
          Create staff
        </button>
        <ul className="mt-6 grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {staff.map((person) => {
            const show = (box: keyof typeof boxes) => () => setOpen({ box, person })
            // Nothing stands alone in the last line
            const buttons = [true, true, person.work?.includes('DELIVER'), seesHistory, person.id !== myId].filter(Boolean).length
            return (
              <li key={person.id} className="card flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="heading" translate="no">
                      {person.fullName}
                    </h2>
                    <p className="font-bold text-muted">
                      <RoleNames person={person} />
                    </p>
                  </div>
                  <StatusBadge status={person.active ? 'active' : 'switched_off'} />
                </div>
                <p className="mt-2 break-words text-sm text-muted" translate="no">
                  {[localPhone(person.phone), person.email].filter(Boolean).join(', ')}
                </p>
                {person.extraRights?.length ? (
                  <p className="mt-1 text-sm text-muted">
                    Also:{' '}
                    {person.extraRights.map((right, index) => (
                      <span key={right}>
                        {index ? ', ' : null}
                        <span>{workWords[right]?.name ?? right}</span>
                      </span>
                    ))}
                  </p>
                ) : null}
                {person.passwordFromOffice ? <p className="mt-1 text-sm font-bold text-warn">Still using the password set by the office</p> : null}
                <div className={cn('mt-auto grid grid-cols-2 justify-items-start gap-x-4 pt-2', buttons % 2 && 'sm:grid-cols-[repeat(3,auto)] sm:justify-between')}>
                  <button type="button" onClick={show('edit')} className="btn-text">
                    <Pencil className="h-4 w-4" aria-hidden />
                    Edit
                  </button>
                  <button type="button" onClick={show('password')} className="btn-text">
                    <KeyRound className="h-4 w-4" aria-hidden />
                    Reset password
                  </button>
                  {person.work?.includes('DELIVER') ? (
                    <button type="button" onClick={show('reviews')} className="btn-text">
                      <Star className="h-4 w-4" aria-hidden />
                      Reviews
                    </button>
                  ) : null}
                  {seesHistory ? (
                    <button type="button" onClick={show('history')} className="btn-text">
                      <History className="h-4 w-4" aria-hidden />
                      History
                    </button>
                  ) : null}
                  {person.id === myId ? null : (
                    <button type="button" onClick={show('switch')} className="btn-text text-muted">
                      {person.active ? <PowerOff className="h-4 w-4" aria-hidden /> : <Power className="h-4 w-4" aria-hidden />}
                      {person.active ? 'Switch off' : 'Switch on'}
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
      {isNew ? <NewStaff roles={roles} onSaved={put} onClose={() => setIsNew(false)} /> : null}
      {open && Box ? <Box person={open.person} roles={roles} onSaved={put} onClose={() => setOpen(null)} /> : null}
    </>
  )
}
