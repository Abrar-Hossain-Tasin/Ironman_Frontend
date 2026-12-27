'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useLocale } from 'next-intl'
import { CodeField } from '@/components/auth/code-field'
import { AuthShell } from '@/components/layout/auth-shell'
import { legalDate, PrivacyText, TermsText } from '@/components/layout/legal-texts'
import { Field, inputStyle, mainButton, Problem } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { PasswordField } from '@/components/ui/password-field'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'
import { isGoodPassword, passwordRule } from '@/lib/password'
import { toast } from '@/lib/toast'
import { useAction } from '@/lib/use-action'
import { phoneNumber } from '@/lib/utils'
import { useWantedPage, wantedPage, withWish } from '@/lib/wanted-page'
import type { AuthResponse, CodeSentResponse } from '@/types'

/** First the code goes to the phone number, then the same form makes the account with it. */
export function SignUpView() {
  const router = useRouter()
  const language = useLocale()
  const setAuth = useAuthStore((state) => state.setAuth)
  const { busy, run } = useAction()
  const wanted = useWantedPage()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [sent, setSent] = useState<CodeSentResponse | null>(null)
  const [code, setCode] = useState('')

  const [tried, setTried] = useState(false)
  /** Over the form, because another page would throw away what is typed. */
  const [reading, setReading] = useState<'terms' | 'privacy' | null>(null)

  /** By the name of its field, from top to bottom. */
  const mistakes: Record<string, string | false> = {
    fullName: !fullName.trim() && 'Please enter your name.',
    phone: !phoneNumber(phone) && 'Please enter a valid Bangladeshi phone number (e.g. 01XXXXXXXXX).',
    email: Boolean(email.trim()) && !/^\S+@\S+\.\S+$/.test(email.trim()) && 'Please enter a complete email address, or leave this field empty.',
    password: !isGoodPassword(password) && passwordRule.mistake,
    terms: !acceptedTerms && 'Please accept the Terms of Service and Privacy Policy to continue.'
  }
  const wrong = (name: string) => (tried && mistakes[name]) || undefined

  async function sendCode() {
    setSent(await apiFetch<CodeSentResponse>('/auth/phone-code', { method: 'POST', body: { phone, language } }))
    setCode('')
  }

  async function register() {
    const auth = await apiFetch<AuthResponse>('/auth/register', { method: 'POST', body: { fullName, phone, code, password, email, language } })
    await setAuth(auth)
    toast.success(`Welcome, ${auth.user.fullName}.`)
    router.push(auth.user.email ? withWish('/verify-email', wantedPage()) : (wantedPage() ?? homeOf(auth.user)))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const first = Object.keys(mistakes).find((name) => mistakes[name])
    setTried(Boolean(first))
    if (first) event.currentTarget.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus()
    else void run(sent ? register : sendCode)
  }

  return (
    <AuthShell
      title="Create an account"
      below={
        <>
          Already have an account?{' '}
          <Link href={withWish('/login', wanted)} className="btn-text">
            Sign in
          </Link>
        </>
      }
    >
      <form className="mt-6 space-y-5" onSubmit={submit} noValidate>
        <Field label="Your name" wrong={wrong('fullName')}>
          <input name="fullName" maxLength={120} aria-invalid={Boolean(wrong('fullName'))} autoComplete="name" required value={fullName} onChange={(event) => setFullName(event.target.value)} className={inputStyle} />
        </Field>
        <Field label="Phone number" wrong={wrong('phone')}>
          <input
            name="phone"
            aria-invalid={Boolean(wrong('phone'))}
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
        <Field label="Email (optional)" wrong={wrong('email')}>
          <input type="email" name="email" aria-invalid={Boolean(wrong('email'))} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputStyle} />
        </Field>
        <PasswordField
          label="Password"
          name="password"
          autoComplete="new-password"
          required
          wrong={wrong('password')}
          aria-invalid={Boolean(wrong('password'))}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <div>
        <label className="flex items-start gap-3 py-3 text-sm">
          <input type="checkbox" name="terms" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} />
          <span>
            I agree to the{' '}
            <button type="button" onClick={() => setReading('terms')} className="font-bold text-ironman-red-dark underline underline-offset-4">
              Terms of Service
            </button>{' '}
            and{' '}
            <button type="button" onClick={() => setReading('privacy')} className="font-bold text-ironman-red-dark underline underline-offset-4">
              Privacy Policy
            </button>
            .
          </span>
        </label>
        <Problem text={wrong('terms')} />
        </div>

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
      {reading ? (
        <Modal title={reading === 'terms' ? 'Terms of Service' : 'Privacy Policy'} onClose={() => setReading(null)}>
          <div className="space-y-6">
            {reading === 'terms' ? <TermsText /> : <PrivacyText />}
            <p className="text-sm text-muted">Effective {legalDate}</p>
            <button type="button" className={`${mainButton} w-full`} onClick={() => setReading(null)}>
              Back to the form
            </button>
          </div>
        </Modal>
      ) : null}
    </AuthShell>
  )
}
