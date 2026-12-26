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
    }, 'Your account has been deleted.')
  }

  return (
    <section className="card p-5 sm:p-6" aria-label="Delete account">
      <h2 className="heading">Delete account</h2>
      <p className="mt-1 text-sm text-muted">Available once you have no open orders and no outstanding balance.</p>
      <button type="button" onClick={() => setOpen(true)} className={`${plainButton} mt-3`}>
        Delete my account…
      </button>
      {open ? (
        <Modal title="Delete my account" onClose={() => setOpen(false)}>
          <form onSubmit={remove} className="space-y-4">
            <p>Your name, phone number, email address and addresses will be removed immediately.</p>
            <p>Your orders, payments and photos of clothes will be kept without your name. You will no longer be able to see them, and any remaining credit will expire.</p>
            <p className="font-bold">A deleted account cannot be restored.</p>
            <PasswordField label="Your password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <p className="text-sm">Forgotten your password? Sign out, then use “Forgot password?” on the sign-in page.</p>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => setOpen(false)} className={mainButton}>
                Keep my account
              </button>
              <button type="submit" disabled={busy || !password} className={plainButton}>
                {busy ? 'Please wait…' : 'Delete permanently'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </section>
  )
}
