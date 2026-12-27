'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CodeField } from '@/components/auth/code-field'
import { RequireAuth } from '@/components/auth/require-auth'
import { AuthShell } from '@/components/layout/auth-shell'
import { ErrorHere } from '@/components/ui/error-here'
import { mainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'
import { useAction } from '@/lib/use-action'
import { goOnSignedIn, useWantedPage, wantedPage } from '@/lib/wanted-page'
import type { CodeSentResponse } from '@/types'

/** The own address, and nothing else. Nobody has to do it. */
export function VerifyEmailView() {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const wanted = useWantedPage()
  const open = Boolean(user?.email) && !user?.emailVerified
  return (
    <AuthShell
      title="Verify your email"
      below={
        user ? (
          <Link
            href={wanted ?? homeOf(user)}
            className="btn-text"
            onClick={(event) => {
              event.preventDefault()
              goOnSignedIn(router, wanted ?? homeOf(user))
            }}
          >
            {open ? 'Later' : 'Back'}
          </Link>
        ) : null
      }
    >
      <RequireAuth>
        {open ? <VerifyEmail /> : <p className="mt-2 text-muted">{user?.emailVerified ? 'Your email address has been verified.' : 'There is no email address to verify.'}</p>}
      </RequireAuth>
    </AuthShell>
  )
}

function VerifyEmail() {
  const router = useRouter()
  const { user, setUser } = useAuthStore()
  const { busy, run } = useAction()
  const [sent, setSent] = useState<CodeSentResponse | null>(null)
  const [code, setCode] = useState('')

  if (!user) return null

  async function sendCode() {
    await run(async () => {
      setSent(await apiFetch<CodeSentResponse>('/auth/send-verification', { method: 'POST' }))
      setCode('')
    })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void run(async () => {
      await apiFetch('/auth/verify-email', { method: 'POST', body: { code } })
      if (!user) return
      setUser({ ...user, emailVerified: true })
      goOnSignedIn(router, wantedPage() ?? homeOf(user))
    }, 'Email verified.')
  }

  return (
    <>
      <p className="mt-2 text-muted">
        A verified email address also lets you reset your password by email. Your address is <strong className="break-all text-ironman-navy">{user.email}</strong>.
      </p>
      {sent ? (
        <form onSubmit={submit} className="mt-6 space-y-5">
          <CodeField value={code} onChange={setCode} testCode={sent.testCode} onSendAgain={sendCode} />
          <ErrorHere />
          <button type="submit" disabled={busy || code.length !== 6} className={`${mainButton} w-full`}>
            Verify email
          </button>
        </form>
      ) : (
        <button type="button" disabled={busy} onClick={() => void sendCode()} className={`${mainButton} mt-6 w-full`}>
          Send code
        </button>
      )}
    </>
  )
}
