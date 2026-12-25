'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { inputStyle } from '@/components/ui/form'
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
    <>
      <h3 className="text-lg font-bold text-ironman-navy">Delete my account</h3>
      <p className="mt-2 text-sm text-gray-700">Possible as soon as no order is open and nothing is due.</p>
      <button type="button" onClick={() => setOpen(true)} className="tap-target focus-ring mt-3 rounded-lg border border-ironman-red px-4 py-2 text-sm font-semibold text-ironman-red">
        Delete my account…
      </button>
      {open ? (
        <Modal title="Delete my account" onClose={() => setOpen(false)}>
          <form onSubmit={remove} className="space-y-4 text-gray-700">
            <p>Your name, phone number, e-mail address and addresses are removed at once.</p>
            <p>Your orders, payments and photos of clothes stay without your name. You cannot see them any more, and credits end.</p>
            <p className="font-semibold text-ironman-navy">Nobody can bring the account back.</p>
            <PasswordField label="Your password" className={inputStyle} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <p className="text-sm">Forgotten? Sign out first, then use “Forgot password?” on the sign-in page.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setOpen(false)} className="tap-target focus-ring rounded-lg bg-ironman-navy px-4 py-2 font-semibold text-white">
                Keep my account
              </button>
              <button type="submit" disabled={busy || !password} className="tap-target focus-ring rounded-lg border border-ironman-red px-4 py-2 font-semibold text-ironman-red disabled:opacity-60">
                {busy ? 'Please wait…' : 'Delete for ever'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  )
}
