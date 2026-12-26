'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useLocale } from 'next-intl'
import { CodeField } from '@/components/auth/code-field'
import { AuthShell } from '@/components/layout/auth-shell'
import { Field, inputStyle, mainButton } from '@/components/ui/form'
import { PasswordField } from '@/components/ui/password-field'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'
import { toast } from '@/lib/toast'
import { useAction } from '@/lib/use-action'
import { phoneNumber } from '@/lib/utils'
import type { AuthResponse, CodeSentResponse } from '@/types'

/** First the code goes to the phone number, then the same form makes the account with it. */
export function SignUpView() {
  const router = useRouter()
  const language = useLocale()
  const setAuth = useAuthStore((state) => state.setAuth)
  const { busy, run } = useAction()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [sent, setSent] = useState<CodeSentResponse | null>(null)
  const [code, setCode] = useState('')

  function whatIsWrong() {
    if (!fullName.trim()) return 'Please enter your name.'
    if (!phoneNumber(phone)) return 'Please enter a valid Bangladeshi phone number (e.g. 01XXXXXXXXX).'
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) return 'Please enter a complete email address, or leave this field empty.'
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Your password must have at least 8 characters, including a letter and a digit.'
    if (!acceptedTerms) return 'Please accept the Terms of Service and Privacy Policy to continue.'
    return null
  }

  async function sendCode() {
    setSent(await apiFetch<CodeSentResponse>('/auth/phone-code', { method: 'POST', body: { phone, language } }))
    setCode('')
  }

  async function register() {
    const auth = await apiFetch<AuthResponse>('/auth/register', { method: 'POST', body: { fullName, phone, code, password, email, language } })
    await setAuth(auth)
    toast.success(`Welcome, ${auth.user.fullName}.`)
    router.push(auth.user.email ? '/verify-email' : homeOf(auth.user))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const wrong = whatIsWrong()
    if (wrong) toast.error(wrong)
    else void run(sent ? register : sendCode)
  }

  return (
    <AuthShell
      title="Create an account"
      below={
        <>
          Already have an account?{' '}
          <Link href="/login" className="btn-text">
            Sign in
          </Link>
        </>
      }
    >
      <form className="mt-6 space-y-5" onSubmit={submit} noValidate>
        <Field label="Your name">
          <input name="fullName" autoComplete="name" required value={fullName} onChange={(event) => setFullName(event.target.value)} className={inputStyle} />
        </Field>
        <Field label="Phone number">
          <input
            name="phone"
            autoComplete="tel"
            inputMode="tel"
            placeholder="01XXXXXXXXX"
            required
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value)
              setSent(null) // the code belongs to the number before
            }}
            className={inputStyle}
          />
        </Field>
        <Field label="Email (optional)">
          <input type="email" name="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputStyle} />
        </Field>
        <div>
          <PasswordField label="Password" name="password" autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} aria-describedby="password-rule" />
          <p id="password-rule" className="mt-1 text-sm text-muted">
            At least 8 characters, including a letter and a digit.
          </p>
        </div>
        <label className="flex items-start gap-3 py-3 text-sm">
          <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} />
          <span>
            I agree to the{' '}
            <Link href="/legal/terms" className="font-bold text-ironman-red-dark underline underline-offset-4">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link href="/legal/privacy" className="font-bold text-ironman-red-dark underline underline-offset-4">
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        {sent ? (
          <div className="well p-4">
            <p className="mb-3 text-sm">
              {sent.message} We sent it to <strong>{phone}</strong>.
            </p>
            <CodeField value={code} onChange={setCode} testCode={sent.testCode} onSendAgain={async () => void (await run(sendCode))} />
          </div>
        ) : null}

        <button type="submit" disabled={busy} className={`${mainButton} w-full`}>
          {busy ? 'Please wait…' : sent ? 'Create an account' : 'Send code'}
        </button>
      </form>
    </AuthShell>
  )
}
