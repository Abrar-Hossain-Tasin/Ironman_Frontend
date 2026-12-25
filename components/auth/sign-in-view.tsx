'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AuthShell } from '@/components/layout/auth-shell'
import { Field, inputStyle, mainButton } from '@/components/ui/form'
import { PasswordField } from '@/components/ui/password-field'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'
import { toast } from '@/lib/toast'
import { useAction } from '@/lib/use-action'
import type { AuthResponse } from '@/types'

/** Where somebody wanted to go before the sign-in. Only a page of our own: "//elsewhere" would lead to another website. */
function wantedPage() {
  const next = new URLSearchParams(window.location.search).get('next')
  return next && /^\/[a-z][\w/-]*$/.test(next) ? next : null
}

export function SignInView() {
  const router = useRouter()
  const setAuth = useAuthStore((state) => state.setAuth)
  const { busy, run } = useAction()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void run(async () => {
      const auth = await apiFetch<AuthResponse>('/auth/login', { method: 'POST', body: { login, password } })
      await setAuth(auth)
      toast.success(`Welcome back, ${auth.user.fullName}.`)
      router.push(wantedPage() ?? homeOf(auth.user))
    })
  }

  return (
    <AuthShell
      title="Sign in"
      below={
        <>
          No account yet?{' '}
          <Link href="/register" className="btn-text">
            Create an account
          </Link>
        </>
      }
    >
      <form className="mt-6 space-y-5" onSubmit={submit}>
        <Field label="Phone number or email">
          <input name="login" autoComplete="username" required value={login} onChange={(event) => setLogin(event.target.value)} className={inputStyle} />
        </Field>
        <div>
          <PasswordField label="Password" name="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          <Link href="/forgot-password" className="btn-text mt-1">
            Forgot your password?
          </Link>
        </div>
        <button type="submit" disabled={busy} className={`${mainButton} w-full`}>
          {busy ? 'Please wait…' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  )
}
