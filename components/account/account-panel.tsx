'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { AppVersion } from '@/components/account/app-version'
import { DeleteAccount } from '@/components/account/delete-account'
import { MessagesOnPhone } from '@/components/account/messages-on-phone'
import { CodeField } from '@/components/auth/code-field'
import { LogoutButton } from '@/components/auth/logout-button'
import { HomeScreenHint } from '@/components/home-screen-hint'
import { LanguageToggle } from '@/components/language-toggle'
import { Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { PasswordField } from '@/components/ui/password-field'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { fitsInDock, menuOf } from '@/lib/menu'
import { toast } from '@/lib/toast'
import { useAction } from '@/lib/use-action'
import { dateAndTime, localPhone, phoneNumber } from '@/lib/utils'
import type { CodeSentResponse, SessionResponse, UserSummary } from '@/types'

/** Name, phone number, email address, password and sign-ins. The same for customers and staff. */
export function AccountPanel() {
  return (
    <>
      <ProfileCard />
      <SignInCards />
    </>
  )
}

export function ProfileCard() {
  const user = useAuthStore((state) => state.user)
  if (!user) return null
  return (
    <section className="card p-5 sm:p-6" aria-label="Your details">
      <h2 className="heading">Your details</h2>
      <ProfileForm key={user.id} user={user} />
      {/* Without a menu of its own the phone has no other place for these two */}
      {fitsInDock(menuOf(user)) ? (
        <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-5 lg:hidden">
          <LanguageToggle className="flex-1" />
          <LogoutButton className="flex-1" />
        </div>
      ) : null}
    </section>
  )
}

export function SignInCards() {
  const user = useAuthStore((state) => state.user)
  /** A new password signs out the others, so their list is read again. */
  const [signedOut, setSignedOut] = useState(0)
  if (!user) return null
  return (
    <>
      <HomeScreenHint />
      <MessagesOnPhone />
      <PasswordForm onSignedOut={() => setSignedOut((times) => times + 1)} />
      <SignIns key={signedOut} />
      <AppVersion />
      {user.rights?.includes('DELETE_ACCOUNT') ? <DeleteAccount /> : null}
    </>
  )
}

function ProfileForm({ user }: { user: UserSummary }) {
  const setUser = useAuthStore((state) => state.setUser)
  const [fullName, setFullName] = useState(user.fullName)
  const [phone, setPhone] = useState(localPhone(user.phone))
  const [email, setEmail] = useState(user.email ?? '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [sent, setSent] = useState<CodeSentResponse | null>(null)
  const [phoneCode, setPhoneCode] = useState('')
  const { busy, run } = useAction()

  const language = user.language ?? 'bn'
  const newPhone = phone.trim() !== '' && phoneNumber(phone) !== user.phone
  const newEmail = email.trim() !== (user.email ?? '')

  async function sendCode() {
    setSent(await apiFetch<CodeSentResponse>('/auth/phone-code', { method: 'POST', body: { phone, language } }))
    setPhoneCode('')
  }

  async function save() {
    const updated = await apiFetch<UserSummary>('/users/me', {
      method: 'PUT',
      body: { fullName, phone, email, language, profilePictureUrl: user.profilePictureUrl ?? null, phoneCode, currentPassword }
    })
    setUser(updated)
    setPhone(localPhone(updated.phone))
    setEmail(updated.email ?? '')
    setCurrentPassword('')
    setSent(null)
    toast.success('Profile saved')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void run(newPhone && !sent ? sendCode : save)
  }

  return (
    <form className="mt-4 space-y-4" onSubmit={submit}>
      <Field label="Full name">
        <input className={inputStyle} autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required />
      </Field>
      <Field label="Phone">
        <input
          className={inputStyle}
          inputMode="tel"
          autoComplete="tel"
          required={Boolean(user.phone)}
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value)
            setSent(null) // the code belongs to the number before
          }}
        />
      </Field>
      <div>
        <Field label="Email">
          <input type="email" className={inputStyle} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </Field>
        {user.email && !user.emailVerified && !newEmail ? (
          <p className="text-sm text-muted">
            This email address has not been verified.{' '}
            <Link href="/verify-email" className="btn-text">
              Verify now
            </Link>
          </p>
        ) : null}
      </div>

      {newPhone && sent ? (
        <div className="well p-4">
          <p className="mb-3 text-sm">{sent.message}</p>
          <CodeField value={phoneCode} onChange={setPhoneCode} testCode={sent.testCode} onSendAgain={async () => void (await run(sendCode))} />
        </div>
      ) : null}
      {newPhone || newEmail ? (
        <PasswordField
          label="Enter your password to change your phone number or email address"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          required
        />
      ) : null}
      <button className={`${mainButton} w-full sm:w-auto`} type="submit" disabled={busy}>
        {busy ? 'Please wait…' : newPhone && !sent ? 'Send a code to the new number' : 'Save profile'}
      </button>
    </form>
  )
}

function PasswordForm({ onSignedOut }: { onSignedOut: () => void }) {
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const { busy, run } = useAction()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void run(async () => {
      await apiFetch('/users/me/password', { method: 'PUT', body: { currentPassword, newPassword } })
      setCurrentPassword('')
      setNewPassword('')
      if (user) setUser({ ...user, passwordFromOffice: false })
      onSignedOut()
    }, 'Your password has been updated, and all other devices have been signed out.')
  }

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="password">
      <h2 id="password" className="heading scroll-mt-8">
        Change password
      </h2>
      <form className="mt-4 space-y-4" onSubmit={submit}>
        <PasswordField label="Current password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
        <PasswordField label="New password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
        <button type="submit" disabled={busy} className={`${plainButton} w-full sm:w-auto`}>
          {busy ? 'Please wait…' : 'Save new password'}
        </button>
      </form>
    </section>
  )
}

/** More phones and browsers are shown after a tap. */
const FEW_SIGN_INS = 4

function SignIns() {
  const [sessions, setSessions] = useState<SessionResponse[]>([])
  const [showsAll, setShowsAll] = useState(false)
  const { busy, run } = useAction()

  useEffect(() => {
    apiFetch<SessionResponse[]>('/users/me/sessions').then(setSessions, (err) => toast.error(err instanceof Error ? err.message : 'Something went wrong'))
  }, [])

  function endOthers() {
    void run(async () => {
      await apiFetch('/users/me/sessions', { method: 'DELETE' })
      setSessions((current) => current.filter((session) => session.thisOne))
    }, 'All other devices have been signed out.')
  }

  return (
    <section className="card p-5 sm:p-6" aria-label="Signed-in devices">
      <h2 className="heading">Signed-in devices</h2>
      <ul className="lines mt-2">
        {sessions.slice(0, showsAll ? undefined : FEW_SIGN_INS).map((session) => (
          <li key={session.id} className="py-3">
            <p className="font-bold">
              {session.device ?? 'Unknown device'}
              {session.thisOne ? ' (this device)' : ''}
            </p>
            <p className="text-sm text-muted">Last used {dateAndTime(session.lastUsedAt)}</p>
          </li>
        ))}
      </ul>
      {sessions.length > 1 ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
          <button type="button" disabled={busy} onClick={endOthers} className={plainButton}>
            Sign out of all other devices
          </button>
          {sessions.length > FEW_SIGN_INS && !showsAll ? (
            <button type="button" onClick={() => setShowsAll(true)} className="btn-text">
              Show all
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
