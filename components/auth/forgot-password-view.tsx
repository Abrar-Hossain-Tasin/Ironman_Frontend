'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { KeyRound } from 'lucide-react'
import { toast } from '@/lib/toast'
import { CodeField } from '@/components/auth/code-field'
import { apiFetch } from '@/lib/api'
import type { CodeSentResponse } from '@/types'

const inputStyle =
  'mt-2 w-full rounded-xl border border-ironman-navy-100 bg-white px-4 py-3 text-sm text-ironman-navy outline-none focus:border-ironman-red'
const labelStyle = 'block text-xs font-bold uppercase tracking-wide text-ironman-navy'

/** First the code, then the new password. The second step is also the page /reset-password. */
export function ForgotPasswordView({ haveCode = false }: { haveCode?: boolean }) {
  const router = useRouter()
  const [atSecondStep, setAtSecondStep] = useState(haveCode)
  const [sent, setSent] = useState<CodeSentResponse | null>(null)
  const [login, setLogin] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function sendCode() {
    setSent(await apiFetch<CodeSentResponse>('/auth/forgot-password', { method: 'POST', body: { login } }))
    setCode('')
    setAtSecondStep(true)
  }

  async function changePassword() {
    if (newPassword !== confirm) throw new Error('Passwords do not match')
    if (newPassword.length < 8) throw new Error('Password must be at least 8 characters')
    await apiFetch('/auth/reset-password', { method: 'POST', body: { login, code, newPassword } })
    toast.success('Password updated. You can now sign in.')
    router.push('/login')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    try {
      await (atSecondStep ? changePassword() : sendCode())
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-ironman-navy-50/40 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-ironman-navy-100 bg-white p-8 shadow-luxury">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ironman-red-50 text-ironman-red">
          <KeyRound className="h-6 w-6" aria-hidden />
        </div>
        <h1 className="mt-5 text-center text-2xl font-bold text-ironman-navy">
          {atSecondStep ? 'Set a new password' : 'Forgot your password?'}
        </h1>
        <p className="mt-2 text-center text-sm text-gray-600">
          {atSecondStep
            ? (sent?.message ?? 'Type the code that you got from us, then choose a new password.')
            : 'Type the phone number or email address of your account. We’ll send you a code.'}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className={labelStyle}>
            Phone number or email
            <input
              type="text"
              required
              autoComplete="username"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              className={inputStyle}
            />
          </label>
          {atSecondStep ? (
            <>
              <CodeField value={code} onChange={setCode} testCode={sent?.testCode} />
              <label className={labelStyle}>
                New password
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputStyle}
                />
              </label>
              <label className={labelStyle}>
                Confirm new password
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className={inputStyle}
                />
              </label>
            </>
          ) : null}

          <button
            type="submit"
            disabled={submitting || !login || (atSecondStep && (code.length !== 6 || !newPassword || !confirm))}
            className="focus-ring inline-flex w-full items-center justify-center rounded-xl bg-ironman-red px-4 py-3 text-sm font-bold text-white shadow-glow transition hover:bg-ironman-red-dark disabled:opacity-60"
          >
            {submitting ? 'Please wait…' : atSecondStep ? 'Update password' : 'Send reset code'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-gray-500">
          {atSecondStep ? 'Didn’t get a code? ' : 'Already have a code? '}
          <button
            type="button"
            onClick={() => setAtSecondStep(!atSecondStep)}
            className="font-bold text-ironman-navy hover:text-ironman-red"
          >
            {atSecondStep ? 'Request a new one' : 'Type it here'}
          </button>
        </p>
        <p className="mt-2 text-center text-xs text-gray-500">
          Remembered it?{' '}
          <Link href="/login" className="font-bold text-ironman-navy hover:text-ironman-red">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  )
}
