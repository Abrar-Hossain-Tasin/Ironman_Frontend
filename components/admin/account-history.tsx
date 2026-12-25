'use client'

import { useEffect, useState } from 'react'
import { toast } from '@/lib/toast'
import { Modal } from '@/components/ui/modal'
import { Skeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { dateAndTime, statusLabel } from '@/lib/utils'
import type { AccountHistoryResponse, UserSummary } from '@/types'

type Change = AccountHistoryResponse['changes'][number]

function inWords({ what, oldValue, newValue }: Change) {
  switch (what) {
    case 'created':
      return `Account made, role ${statusLabel(newValue ?? '')}`
    case 'role':
      return `Role changed from ${statusLabel(oldValue ?? '')} to ${statusLabel(newValue ?? '')}`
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

  useEffect(() => {
    apiFetch<AccountHistoryResponse>(`/auth/admin/staff/${person.id}/history`)
      .then(setHistory)
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Could not load the history'))
  }, [person.id])

  return (
    <Modal title={`History of ${person.fullName}`} onClose={onClose}>
      {history ? (
        <>
          <h4 className="font-bold text-ironman-navy">Changes</h4>
          <ul className="mt-2 space-y-2">
            {history.changes.map((change, index) => (
              <li key={index} className="rounded-lg bg-ironman-navy-50 px-3 py-2 text-sm">
                <p className="font-semibold text-ironman-navy">{inWords(change)}</p>
                <p className="text-gray-700">“{change.reason}”</p>
                <p className="text-xs text-gray-600">
                  {dateAndTime(change.changedAt)}, {change.changedBy}
                </p>
              </li>
            ))}
          </ul>
          {history.changes.length === 0 ? <p className="mt-2 text-sm text-gray-600">No changes yet.</p> : null}

          <h4 className="mt-5 font-bold text-ironman-navy">Phones and browsers of the last 30 days</h4>
          <ul className="mt-2 space-y-2">
            {history.signIns.map((signIn, index) => (
              <li key={index} className="rounded-lg bg-ironman-navy-50 px-3 py-2 text-sm">
                <p className="font-semibold text-ironman-navy">{signIn.device ?? 'Unknown phone or browser'}</p>
                <p className="text-gray-700">
                  {signIn.endedAt ? `Signed out ${dateAndTime(signIn.endedAt)}` : 'Still signed in'}
                </p>
                <p className="text-xs text-gray-600">Last used {dateAndTime(signIn.lastUsedAt)}</p>
              </li>
            ))}
          </ul>
          {history.signIns.length === 0 ? <p className="mt-2 text-sm text-gray-600">None.</p> : null}
        </>
      ) : (
        <Skeleton className="h-40 w-full" />
      )}
    </Modal>
  )
}
