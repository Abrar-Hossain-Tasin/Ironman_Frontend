'use client'

import { useCallback, useEffect, useState } from 'react'
import { History, KeyRound, Pencil, Power, PowerOff, Star, UserPlus } from 'lucide-react'
import { AccountHistory } from '@/components/admin/account-history'
import { EditStaff, NewPassword, NewStaff, SwitchStaff } from '@/components/admin/staff-forms'
import { StaffReviews } from '@/components/admin/staff-reviews'
import { mainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { useAuthStore, useRight } from '@/lib/auth-store'
import { localPhone, statusLabel } from '@/lib/utils'
import type { UserSummary } from '@/types'

const boxes = { edit: EditStaff, password: NewPassword, switch: SwitchStaff, history: AccountHistory, reviews: StaffReviews }

export function AdminStaff() {
  const myId = useAuthStore((state) => state.user?.id)
  const seesHistory = useRight('ACCOUNT_HISTORY')
  const [staff, setStaff] = useState<UserSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [open, setOpen] = useState<{ box: keyof typeof boxes; person: UserSummary } | null>(null)
  const Box = open ? boxes[open.box] : null

  const load = useCallback(() => apiFetch<UserSummary[]>('/admin/staff').then(setStaff, (err) => setError(err instanceof Error ? err.message : 'The staff list could not be loaded.')), [])
  useEffect(() => {
    void load()
  }, [load])

  const put = (person: UserSummary) => setStaff((now) => (now?.some((one) => one.id === person.id) ? now.map((one) => (one.id === person.id ? person : one)) : [...(now ?? []), person]))

  if (!staff) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={8} />
  return (
    <>
      <button type="button" onClick={() => setIsNew(true)} className={mainButton}>
        <UserPlus className="h-5 w-5" aria-hidden />
        Create staff
      </button>
      <ul className="mt-6 grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {staff.map((person) => {
          const show = (box: keyof typeof boxes) => () => setOpen({ box, person })
          return (
            <li key={person.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="heading" translate="no">
                    {person.fullName}
                  </h2>
                  <p className="font-bold text-muted">{statusLabel(person.role)}</p>
                </div>
                <StatusBadge status={person.active ? 'active' : 'switched_off'} />
              </div>
              <p className="mt-2 break-words text-sm text-muted" translate="no">
                {[localPhone(person.phone), person.email].filter(Boolean).join(', ')}
              </p>
              {person.passwordFromOffice ? <p className="mt-1 text-sm font-bold text-warn">Still using the password set by the office</p> : null}
              <div className="mt-auto flex flex-wrap gap-x-5 pt-2">
                <button type="button" onClick={show('edit')} className="btn-text">
                  <Pencil className="h-4 w-4" aria-hidden />
                  Edit
                </button>
                <button type="button" onClick={show('password')} className="btn-text">
                  <KeyRound className="h-4 w-4" aria-hidden />
                  Reset password
                </button>
                {person.role === 'delivery_man' ? (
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
                  <button type="button" onClick={show('switch')} className="btn-text">
                    {person.active ? <PowerOff className="h-4 w-4" aria-hidden /> : <Power className="h-4 w-4" aria-hidden />}
                    {person.active ? 'Switch off' : 'Switch on'}
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {isNew ? <NewStaff onSaved={put} onClose={() => setIsNew(false)} /> : null}
      {open && Box ? <Box person={open.person} onSaved={put} onClose={() => setOpen(null)} /> : null}
    </>
  )
}
