'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { MailCheck, ShieldCheck } from 'lucide-react'
import { toast } from '@/lib/toast'
import { CodeField } from '@/components/auth/code-field'
import { RequireAuth } from '@/components/auth/require-auth'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'
import type { CodeSentResponse } from '@/types'

const buttonStyle =
  'focus-ring inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ironman-red px-4 py-3 text-sm font-bold text-white shadow-glow transition hover:bg-ironman-red-dark disabled:opacity-60'

/** The own address, and nothing else. Nobody has to do it. */
export function VerifyEmailView() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ironman-navy-50/40 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-ironman-navy-100 bg-white p-8 shadow-luxury">
        <RequireAuth>
          <VerifyEmail />
        </RequireAuth>
      </div>
    </main>
  )
}

function VerifyEmail() {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)
  const [sent, setSent] = useState<CodeSentResponse | null>(null)
  const [code, setCode] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!user) return null
  const home = homeOf(user)
  const open = Boolean(user.email) && !user.emailVerified

  async function sendCode() {
    try {
      setSent(await apiFetch<CodeSentResponse>('/auth/send-verification', { method: 'POST' }))
      setCode('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send a code')
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    setSubmitting(true)
    try {
      await apiFetch('/auth/verify-email', { method: 'POST', body: { code } })
      toast.success('Email verified.')
      setUser({ ...user, emailVerified: true })
      router.push(home)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Verification failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ironman-red-50 text-ironman-red">
        <MailCheck className="h-6 w-6" aria-hidden />
      </div>
      <h1 className="mt-5 text-center text-2xl font-bold text-ironman-navy">Verify your email</h1>
      <p className="mt-2 text-center text-sm text-gray-600">
        {open ? (
          <>
            With a verified address you can choose a new password by email too. Yours is{' '}
            <span className="break-all font-bold text-ironman-navy">{user.email}</span>.
          </>
        ) : (
          'There is no email address to verify.'
        )}
      </p>

      {open && !sent ? (
        <button type="button" onClick={() => void sendCode()} className={`${buttonStyle} mt-6`}>
          Send me a code
        </button>
      ) : null}
      {open && sent ? (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <CodeField value={code} onChange={setCode} testCode={sent.testCode} onSendAgain={sendCode} />
          <button type="submit" disabled={submitting || code.length !== 6} className={buttonStyle}>
            <ShieldCheck className="h-4 w-4" aria-hidden />
            {submitting ? 'Verifying…' : 'Verify email'}
          </button>
        </form>
      ) : null}

      <p className="mt-6 text-center text-xs">
        <Link href={home} className="font-bold text-ironman-navy hover:text-ironman-red">
          {open ? 'Later' : 'Back'}
        </Link>
      </p>
    </>
  )
}
