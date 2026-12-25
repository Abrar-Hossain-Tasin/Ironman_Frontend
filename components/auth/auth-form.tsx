'use client'

import { FormEvent, useState, useId } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Mail, Lock, User, Phone, Eye, EyeOff } from 'lucide-react'
import { useLocale } from 'next-intl'
import { toast } from '@/lib/toast'
import { CodeField } from '@/components/auth/code-field'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { homeOf } from '@/lib/menu'
import { phoneNumber } from '@/lib/utils'
import type { AuthResponse, CodeSentResponse } from '@/types'

function isStrongPassword(password: string) {
  // Min 8 chars and at least one letter + one digit. Keeps friction low while
  // ruling out obvious junk like "password" or "12345678".
  return password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password)
}

function passwordStrength(password: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++
  const labels = ['Too short', 'Weak', 'Okay', 'Strong', 'Excellent'] as const
  return { score: score as 0 | 1 | 2 | 3 | 4, label: labels[score] }
}

// ─── Reusable Animated Input ───────────────────────────────────────────────
function FloatingInput({
  name,
  label,
  type = 'text',
  icon: Icon,
  required,
  minLength,
  delay = 0,
  shake = false,
  value,
  onChange,
  trailing,
  inputType,
  autoComplete,
  inputMode,
  pattern
}: any) {
  const [focused, setFocused] = useState(false)
  const [internal, setInternal] = useState('')
  const isControlled = value !== undefined
  const current = isControlled ? value : internal
  const hasValue = String(current ?? '').length > 0
  const id = useId()

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.div animate={shake ? { x: [0, -8, 8, -8, 8, 0] } : {}} className="relative">
        <div className={`absolute left-4 top-1/2 -translate-y-1/2 transition-all duration-300 ${focused ? 'scale-110 text-ironman-red' : 'text-gray-300'}`}>
          <Icon className="h-4 w-4" />
        </div>
        <input
          id={id}
          name={name}
          type={inputType ?? type}
          required={required}
          minLength={minLength}
          placeholder=" "
          autoComplete={autoComplete}
          inputMode={inputMode}
          pattern={pattern}
          value={current ?? ''}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => {
            if (!isControlled) setInternal(e.target.value)
            onChange?.(e)
          }}
          className={`peer w-full rounded-2xl border bg-white pl-11 ${trailing ? 'pr-12' : 'pr-4'} pt-6 pb-2 font-body text-sm text-ironman-navy outline-none transition-all duration-300
            ${focused ? 'border-ironman-red shadow-[0_0_15px_rgba(216,27,42,0.1)]' : 'border-ironman-navy-100 hover:border-ironman-navy-200'}`}
        />
        <label htmlFor={id} className={`pointer-events-none absolute left-11 font-body transition-all duration-300
            ${focused || hasValue ? 'top-2 text-[10px] font-bold uppercase tracking-wider text-ironman-red' : 'top-1/2 -translate-y-1/2 text-sm text-gray-400'}`}>
          {label}
        </label>
        {trailing ? <div className="absolute right-3 top-1/2 -translate-y-1/2">{trailing}</div> : null}
      </motion.div>
    </motion.div>
  )
}

function PasswordInput({ isNew, value, onChange, shake }: { isNew: boolean; value: string; onChange: (password: string) => void; shake: boolean }) {
  const [shown, setShown] = useState(false)
  return (
    <FloatingInput
      name="password"
      label="Password"
      inputType={shown ? 'text' : 'password'}
      icon={Lock}
      required
      minLength={8}
      delay={0.25}
      shake={shake}
      value={value}
      onChange={(e: any) => onChange(e.target.value)}
      autoComplete={isNew ? 'new-password' : 'current-password'}
      trailing={
        <button
          type="button"
          onClick={() => setShown((v) => !v)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          className="rounded-full p-1.5 text-gray-400 hover:bg-ironman-navy-50 hover:text-ironman-navy"
        >
          {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
    />
  )
}

function SubmitButton({ busy, children }: { busy: boolean; children: string }) {
  return (
    <motion.button
      type="submit"
      disabled={busy}
      whileTap={{ scale: 0.96 }}
      className="relative h-14 w-full overflow-hidden rounded-2xl bg-ironman-red font-body font-bold text-white shadow-glow transition-all hover:shadow-luxury disabled:opacity-70"
    >
      <span className="relative z-10">{busy ? 'Please wait...' : children}</span>
      <div className="absolute inset-0 z-0 animate-shimmer-sweep bg-shimmer" style={{ backgroundSize: '200% 100%' }} />
    </motion.button>
  )
}

/** One request at a time. Says what went wrong. */
function useSending() {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function send(request: () => Promise<void>) {
    setBusy(true)
    setFailed(false)
    try {
      await request()
    } catch (err) {
      setFailed(true)
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return { busy, failed, send }
}

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  return mode === 'login' ? <SignInForm /> : <SignUpForm />
}

/** Where somebody wanted to go before the sign-in. Only a page of our own: "//elsewhere" would lead to another website. */
function wantedPage() {
  const next = new URLSearchParams(window.location.search).get('next')
  return next && /^\/[a-z][\w/-]*$/.test(next) ? next : null
}

function SignInForm() {
  const router = useRouter()
  const setAuth = useAuthStore((state) => state.setAuth)
  const { busy, failed, send } = useSending()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void send(async () => {
      const auth = await apiFetch<AuthResponse>('/auth/login', { method: 'POST', body: { login, password } })
      await setAuth(auth)
      toast.success(`Welcome back, ${auth.user.fullName}.`)
      router.push(wantedPage() ?? homeOf(auth.user))
    })
  }

  return (
    <form className="mt-8 space-y-4" onSubmit={submit} noValidate>
      <FloatingInput
        name="login"
        label="Phone Number or Email"
        icon={User}
        required
        delay={0.2}
        shake={failed}
        autoComplete="username"
        value={login}
        onChange={(e: any) => setLogin(e.target.value)}
      />
      <PasswordInput isNew={false} value={password} onChange={setPassword} shake={failed} />
      <div className="flex justify-end pt-1">
        <Link href="/forgot-password" className="text-xs font-bold text-ironman-red underline-offset-4 hover:underline">
          Forgot password?
        </Link>
      </div>
      <SubmitButton busy={busy}>Sign In</SubmitButton>
    </form>
  )
}

/** First the code goes to the phone number, then the same form makes the account with it. */
function SignUpForm() {
  const router = useRouter()
  const language = useLocale()
  const setAuth = useAuthStore((state) => state.setAuth)
  const { busy, failed, send } = useSending()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [sent, setSent] = useState<CodeSentResponse | null>(null)
  const [code, setCode] = useState('')
  const strength = passwordStrength(password)

  function whatIsWrong() {
    if (!fullName.trim()) return 'Please type your name.'
    if (!phoneNumber(phone)) return 'Enter a valid Bangladesh phone number (e.g. 01XXXXXXXXX).'
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) return 'This email address is not complete. You can also leave it empty.'
    if (!isStrongPassword(password)) return 'Password must be at least 8 characters and include a letter and a digit.'
    if (!acceptedTerms) return 'Please accept the Terms of Service and Privacy Policy to continue.'
    return null
  }

  async function sendCode() {
    setSent(await apiFetch<CodeSentResponse>('/auth/phone-code', { method: 'POST', body: { phone, language } }))
    setCode('')
  }

  async function register() {
    const auth = await apiFetch<AuthResponse>('/auth/register', {
      method: 'POST',
      body: { fullName, phone, code, password, email, language }
    })
    await setAuth(auth)
    toast.success(`Welcome, ${auth.user.fullName}.`)
    router.push(auth.user.email ? '/verify-email' : homeOf(auth.user))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const wrong = whatIsWrong()
    if (wrong) {
      toast.error(wrong)
      return
    }
    void send(sent ? register : sendCode)
  }

  const meterColor =
    strength.score >= 3 ? 'bg-emerald-500' : strength.score === 2 ? 'bg-amber-400' : 'bg-ironman-red'

  return (
    <form className="mt-8 space-y-4" onSubmit={submit} noValidate>
      <FloatingInput
        name="fullName"
        label="Full Name"
        icon={User}
        required
        delay={0.1}
        shake={failed}
        autoComplete="name"
        value={fullName}
        onChange={(e: any) => setFullName(e.target.value)}
      />
      <FloatingInput
        name="phone"
        label="Phone Number (01XXXXXXXXX)"
        icon={Phone}
        required
        delay={0.15}
        shake={failed}
        autoComplete="tel"
        inputMode="tel"
        value={phone}
        onChange={(e: any) => {
          setPhone(e.target.value)
          setSent(null) // the code belongs to the number before
        }}
      />
      <FloatingInput
        name="email"
        label="Email Address (optional)"
        type="email"
        icon={Mail}
        delay={0.2}
        shake={failed}
        autoComplete="email"
        value={email}
        onChange={(e: any) => setEmail(e.target.value)}
      />
      <PasswordInput isNew value={password} onChange={setPassword} shake={failed} />

      {password ? (
        <div className="px-2">
          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className={`h-full transition-all duration-300 ${meterColor}`}
              style={{ width: `${Math.max(10, (strength.score / 4) * 100)}%` }}
            />
          </div>
          <p className="mt-1 text-[11px] font-semibold text-gray-500">{strength.label}</p>
        </div>
      ) : null}

      <label className="flex items-start gap-2 px-2 text-xs text-gray-600">
        <input
          type="checkbox"
          checked={acceptedTerms}
          onChange={(e) => setAcceptedTerms(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-ironman-red"
        />
        <span>
          I agree to the{' '}
          <Link href="/legal/terms" className="font-semibold text-ironman-red hover:underline">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link href="/legal/privacy" className="font-semibold text-ironman-red hover:underline">
            Privacy Policy
          </Link>
          .
        </span>
      </label>

      {sent ? (
        <div className="rounded-2xl border border-ironman-navy-100 bg-white p-4">
          <p className="mb-3 text-sm text-gray-600">
            {sent.message} It went to <strong className="text-ironman-navy">{phone}</strong>.
          </p>
          <CodeField value={code} onChange={setCode} testCode={sent.testCode} onSendAgain={() => send(sendCode)} />
        </div>
      ) : null}

      <SubmitButton busy={busy}>{sent ? 'Create Account' : 'Send Me a Code'}</SubmitButton>
    </form>
  )
}
