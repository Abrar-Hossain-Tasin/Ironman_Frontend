'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { mainButton, plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { PasswordField } from '@/components/ui/password-field'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { useAction } from '@/lib/use-action'

/** Only for customers. The accounts of the staff are switched off by the owner, because their names stand in the books. */
export function DeleteAccount() {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const clearAuth = useAuthStore((state) => state.clearAuth)
  const router = useRouter()
  const { busy, run } = useAction()

  function remove(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch('/users/me/delete', { method: 'POST', body: { password } })
      clearAuth()
      router.replace('/')
    }, 'Your account is deleted.')
  }

  return (
    <section className="card p-5 sm:p-6" aria-label="Delete account">
      <h2 className="heading">Delete account</h2>
      <p className="mt-1 text-sm text-muted">Possible as soon as no order is open and nothing is due.</p>
      <button type="button" onClick={() => setOpen(true)} className={`${plainButton} mt-3`}>
        Delete my account…
      </button>
      {open ? (
        <Modal title="Delete my account" onClose={() => setOpen(false)}>
          <form onSubmit={remove} className="space-y-4">
            <p>Your name, phone number, e-mail address and addresses are removed at once.</p>
            <p>Your orders, payments and photos of clothes stay without your name. You cannot see them any more, and credits end.</p>
            <p className="font-bold">Nobody can bring the account back.</p>
            <PasswordField label="Your password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <p className="text-sm">Forgotten? Sign out first, then use “Forgot password?” on the sign-in page.</p>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => setOpen(false)} className={mainButton}>
                Keep my account
              </button>
              <button type="submit" disabled={busy || !password} className={plainButton}>
                {busy ? 'Please wait…' : 'Delete for ever'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </section>
  )
}
