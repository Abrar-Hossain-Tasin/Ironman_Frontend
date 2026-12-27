'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CodeField } from '@/components/auth/code-field'
import { AuthShell } from '@/components/layout/auth-shell'
import { ErrorHere } from '@/components/ui/error-here'
import { Field, inputStyle, mainButton } from '@/components/ui/form'
import { PasswordField } from '@/components/ui/password-field'
import { apiFetch } from '@/lib/api'
import { toast } from '@/lib/toast'
import { keepTyped, typedBefore } from '@/lib/typed'
import { useAction } from '@/lib/use-action'
import type { CodeSentResponse } from '@/types'

/** First the code, then the new password. The second step is also the page /reset-password. */
export function ForgotPasswordView({ haveCode = false }: { haveCode?: boolean }) {
  const router = useRouter()
  const { busy, run } = useAction()
  const [atSecondStep, setAtSecondStep] = useState(haveCode)
  const [sent, setSent] = useState<CodeSentResponse | null>(null)
  const [login, setLogin] = useState(() => typedBefore<string>('login') ?? '')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')

  async function sendCode() {
    setSent(await apiFetch<CodeSentResponse>('/auth/forgot-password', { method: 'POST', body: { login } }))
    setCode('')
    setAtSecondStep(true)
  }

  async function changePassword() {
    await apiFetch('/auth/reset-password', { method: 'POST', body: { login, code, newPassword } })
    keepTyped('login', login)
    toast.success('Your password has been updated. You can now sign in.')
    router.push('/login')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void run(atSecondStep ? changePassword : sendCode)
  }

  return (
    <AuthShell
      title={atSecondStep ? 'Set a new password' : 'Forgot your password?'}
      text={
        atSecondStep
          ? (sent?.message ?? 'Enter the code we sent you, then choose a new password.')
          : 'Enter the phone number or email address of your account and we will send you a code.'
      }
      below={
        <Link href="/login" className="btn-text">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={submit} className="mt-6 space-y-5">
        <Field label="Phone number or email">
          <input required autoComplete="username" value={login} onChange={(event) => setLogin(event.target.value)} className={inputStyle} />
        </Field>
        {atSecondStep ? (
          <>
            <CodeField value={code} onChange={setCode} testCode={sent?.testCode} />
            <PasswordField label="New password" required autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
          </>
        ) : null}
        <ErrorHere />
        <button type="submit" disabled={busy || !login || (atSecondStep && (code.length !== 6 || !newPassword))} className={`${mainButton} w-full`}>
          {busy ? 'Please wait…' : atSecondStep ? 'Update password' : 'Send code'}
        </button>
        <p className="text-center text-sm text-muted">
          {atSecondStep ? 'Didn’t get a code? ' : 'Already have a code? '}
          <button type="button" onClick={() => setAtSecondStep(!atSecondStep)} className="btn-text">
            {atSecondStep ? 'Request a new one' : 'Enter it here'}
          </button>
        </p>
      </form>
    </AuthShell>
  )
}
