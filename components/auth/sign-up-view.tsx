'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useLocale } from 'next-intl'
import { ErrorHere } from '@/components/ui/error-here'
import { CodeField } from '@/components/auth/code-field'
import { AuthShell } from '@/components/layout/auth-shell'
import { AreaLine } from '@/components/layout/shop-facts'
import { PolicyText } from '@/components/layout/policy-text'
import { Field, inputStyle, mainButton, Problem } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { PasswordField } from '@/components/ui/password-field'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'
import { isGoodPassword, passwordRule } from '@/lib/password'
import { policyTitles } from '@/lib/policies'
import { toast } from '@/lib/toast'
import { keepTyped } from '@/lib/typed'
import { useAction } from '@/lib/use-action'
import { phoneNumber } from '@/lib/utils'
import { goOnSignedIn, useWantedPage, wantedPage, withWish } from '@/lib/wanted-page'
import type { AuthResponse, CodeSentResponse } from '@/types'

/**
 * Higher than its words for a thumb, but the line is not, otherwise the words stand lower than the box in front of them.
 * The first link grows upwards and the second one downwards, so on a narrow phone none lies over the words of the other.
 */
const policyLink = 'font-bold text-ironman-red-dark underline underline-offset-4'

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

  /** This number has an account. Known only to who has the code, so nobody can find out whose number we know. */
  const [isTaken, setIsTaken] = useState(false)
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
    const auth = await apiFetch<AuthResponse>('/auth/register', { method: 'POST', body: { fullName, phone, code, password, email, language } }).catch((problem: Error) => {
      if (problem.message !== taken) throw problem
      keepTyped('login', phone)
      setIsTaken(true)
    })
    if (!auth) return
    await setAuth(auth)
    toast.success(`Welcome, ${auth.user.fullName}.`)
    if (auth.user.email) router.replace(withWish('/verify-email', wantedPage()))
    else goOnSignedIn(router, wantedPage() ?? homeOf(auth.user))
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
      <AreaLine className="mt-3" />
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
              setIsTaken(false)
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
          <span className="mt-0.5">
            I agree to the{' '}
            <button type="button" onClick={() => setReading('terms')} className={`${policyLink} -mb-1 -mt-2.5 pb-1 pt-2.5`}>
              Terms of Service
            </button>{' '}
            and{' '}
            <button type="button" onClick={() => setReading('privacy')} className={`${policyLink} -mb-2.5 -mt-1 pb-2.5 pt-1`}>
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
              {`We sent a code by SMS to ${phone}.`}
            </p>
            <CodeField value={code} onChange={setCode} testCode={sent.testCode} onSendAgain={async () => void (await run(sendCode))} />
          </div>
        ) : null}

        {isTaken ? (
          <div className="note-warn" role="alert">
            <p className="font-bold">This number already has an account.</p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link href={withWish('/login', wanted)} className="btn-plain px-4">
                Sign in
              </Link>
              <Link href="/forgot-password" className="btn-plain px-4">
                Choose a new password
              </Link>
            </div>
          </div>
        ) : null}
        <ErrorHere />
        <button type="submit" disabled={busy} className={`${mainButton} w-full`}>
          {busy ? 'Please wait…' : sent ? 'Create an account' : 'Send code'}
        </button>
      </form>
      {reading ? (
        <Reading of={reading} onClose={() => setReading(null)} />
      ) : null}
    </AuthShell>
  )
}

/** The answer of the backend to a number that is known. */
const taken = 'This number already has an account. Please sign in, or choose a new password.'

function Reading({ of, onClose }: { of: 'terms' | 'privacy'; onClose: () => void }) {
  return (
    <Modal title={policyTitles[of]} onClose={onClose}>
      <div className="space-y-6">
        <PolicyText of={of} />
        <button type="button" className={`${mainButton} w-full`} onClick={onClose}>
          Back to the form
        </button>
      </div>
    </Modal>
  )
}
