'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AuthShell } from '@/components/layout/auth-shell'
import { ErrorHere } from '@/components/ui/error-here'
import { Field, inputStyle, mainButton } from '@/components/ui/form'
import { PasswordField } from '@/components/ui/password-field'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'
import { keepTyped, typedBefore } from '@/lib/typed'
import { useAction } from '@/lib/use-action'
import { goOnSignedIn, useWantedPage, wantedPage, withWish } from '@/lib/wanted-page'
import type { AuthResponse } from '@/types'

export function SignInView() {
  const router = useRouter()
  const setAuth = useAuthStore((state) => state.setAuth)
  const { busy, run } = useAction()
  const wanted = useWantedPage()
  const [login, setLogin] = useState(() => typedBefore<string>('login') ?? '')
  const [password, setPassword] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void run(async () => {
      const auth = await apiFetch<AuthResponse>('/auth/login', { method: 'POST', body: { login, password } })
      await setAuth(auth)
      goOnSignedIn(router, wantedPage() ?? homeOf(auth.user))
    })
  }

  return (
    <AuthShell
      title="Sign in"
      text={wanted === '/customer/orders/new' ? 'Please sign in to book a pickup. New here? Create an account, and the booking opens right after it.' : undefined}
      below={
        <>
          No account yet?{' '}
          <Link href={withWish('/register', wanted)} className="btn-text">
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
          <Link href="/forgot-password" onClick={() => keepTyped('login', login)} className="btn-text mt-1">
            Forgot your password?
          </Link>
        </div>
        <ErrorHere />
        <button type="submit" disabled={busy} className={`${mainButton} w-full`}>
          {busy ? 'Please wait…' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  )
}
