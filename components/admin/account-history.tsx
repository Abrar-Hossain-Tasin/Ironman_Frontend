'use client'

import { useCallback, useEffect, useState } from 'react'
import { LoadError } from '@/components/ui/load-error'
import { Modal } from '@/components/ui/modal'
import { Skeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { rolesText, worksText } from '@/lib/history'
import { dateAndTime, statusLabel } from '@/lib/utils'
import type { AccountHistoryResponse, UserSummary } from '@/types'

type Change = AccountHistoryResponse['changes'][number]

function inWords({ what, oldValue, newValue }: Change) {
  switch (what) {
    case 'created':
      return newValue ? `Account created. Roles: ${rolesText(newValue)}` : 'Account created'
    case 'role':
      return newValue ? (oldValue ? `Roles changed: ${rolesText(oldValue)} → ${rolesText(newValue)}` : `Roles: ${rolesText(newValue)}`) : 'All roles taken away'
    case 'extra_work':
      return newValue ? `Work beside the roles: ${worksText(newValue)}` : 'No work beside the roles any more'
    case 'active':
      return newValue === 'true' ? 'Switched on' : 'Switched off'
    case 'password':
      return 'New password'
    default:
      return `${statusLabel(what)} changed`
  }
}

/** For the owner: who changed this account, when and why, and where the person was signed in. */
export function AccountHistory({ person, onClose }: { person: UserSummary; onClose: () => void }) {
  const [history, setHistory] = useState<AccountHistoryResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    () => apiFetch<AccountHistoryResponse>(`/auth/admin/staff/${person.id}/history`).then(setHistory, (err) => setError(err instanceof Error ? err.message : 'The history could not be loaded.')),
    [person.id]
  )
  useEffect(() => {
    void load()
  }, [load])

  return (
    <Modal title={`History of ${person.fullName}`} onClose={onClose}>
      {history ? (
        <>
          <h4 className="font-bold">Changes</h4>
          <ul className="mt-2 space-y-2">
            {history.changes.map((change, index) => (
              <li key={index} className="well px-4 py-3 text-sm">
                <p className="font-bold">{inWords(change)}</p>
                <p>“{change.reason}”</p>
                <p className="text-xs text-muted">
                  {dateAndTime(change.changedAt)}, {change.changedBy}
                </p>
              </li>
            ))}
          </ul>
          {history.changes.length === 0 ? <p className="mt-2 text-sm text-muted">No changes yet.</p> : null}

          <h4 className="mt-5 font-bold">Devices used in the last 30 days</h4>
          <ul className="mt-2 space-y-2">
            {history.signIns.map((signIn, index) => (
              <li key={index} className="well px-4 py-3 text-sm">
                <p className="font-bold">{signIn.device ?? 'Unknown device'}</p>
                <p>
                  {signIn.endedAt ? `Signed out ${dateAndTime(signIn.endedAt)}` : 'Still signed in'}
                </p>
                <p className="text-xs text-muted">Last used {dateAndTime(signIn.lastUsedAt)}</p>
              </li>
            ))}
          </ul>
          {history.signIns.length === 0 ? <p className="mt-2 text-sm text-muted">None.</p> : null}
        </>
      ) : error ? (
        <LoadError text={error} onRetry={load} />
      ) : (
        <Skeleton className="h-40 w-full" />
      )}
    </Modal>
  )
}
