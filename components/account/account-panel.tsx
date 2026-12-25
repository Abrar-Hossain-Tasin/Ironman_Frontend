'use client'

import { FormEvent, useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from '@/lib/toast'
import { CodeField } from '@/components/auth/code-field'
import { PasswordField } from '@/components/ui/password-field'
import { DeleteAccount } from '@/components/account/delete-account'
import { MessagesOnPhone } from '@/components/account/messages-on-phone'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { dateAndTime, localPhone, phoneNumber } from '@/lib/utils'
import type { CodeSentResponse, SessionResponse, UserSummary } from '@/types'

const inputStyle = 'tap-target mt-2 w-full rounded-lg border border-ironman-navy-100 bg-ironman-navy-50 px-3 py-2 focus-ring'
const labelStyle = 'text-xs font-medium uppercase tracking-wide text-gray-500'

function say(err: unknown) {
  toast.error(err instanceof Error ? err.message : 'Something went wrong')
}

/** Name, phone number, email address, password and sign-ins. The same for customers and staff. */
export function AccountPanel() {
  const user = useAuthStore((state) => state.user)
  if (!user) return null

  return (
    <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative h-20 w-20 overflow-hidden rounded-full bg-ironman-navy-50 ring-1 ring-ironman-navy-100">
          {user.profilePictureUrl ? (
            <img src={user.profilePictureUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full w-full place-items-center text-2xl font-bold text-ironman-navy">
              {user.fullName.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
        <h2 className="text-xl font-bold text-ironman-navy">Profile</h2>
      </div>
      <ProfileForm key={user.id} user={user} />
      <hr className="my-6 border-ironman-navy-100" />
      <PasswordForm />
      <hr className="my-6 border-ironman-navy-100" />
      <SignIns />
      {user.rights?.includes('DELETE_ACCOUNT') ? (
        <>
          <hr className="my-6 border-ironman-navy-100" />
          <DeleteAccount />
        </>
      ) : null}
    </section>
  )
}

function ProfileForm({ user }: { user: UserSummary }) {
  const setUser = useAuthStore((state) => state.setUser)
  const [fullName, setFullName] = useState(user.fullName)
  const [phone, setPhone] = useState(localPhone(user.phone))
  const [email, setEmail] = useState(user.email ?? '')
  const [language, setLanguage] = useState(user.language ?? 'bn')
  const [currentPassword, setCurrentPassword] = useState('')
  const [sent, setSent] = useState<CodeSentResponse | null>(null)
  const [phoneCode, setPhoneCode] = useState('')
  const [saving, setSaving] = useState(false)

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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    try {
      await (newPhone && !sent ? sendCode() : save())
    } catch (err) {
      say(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="mt-4 space-y-3" onSubmit={submit}>
      <label className="block">
        <span className={labelStyle}>Full name</span>
        <input className={inputStyle} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
      </label>
      <label className="block">
        <span className={labelStyle}>Phone</span>
        <input
          className={inputStyle}
          inputMode="tel"
          autoComplete="tel"
          required={Boolean(user.phone)}
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value)
            setSent(null) // the code belongs to the number before
          }}
        />
      </label>
      <label className="block">
        <span className={labelStyle}>Email</span>
        <input
          type="email"
          className={inputStyle}
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      {user.email && !user.emailVerified && !newEmail ? (
        <p className="text-sm text-gray-600">
          This address is not verified.{' '}
          <Link href="/verify-email" className="font-semibold text-ironman-red hover:underline">
            Verify it
          </Link>
        </p>
      ) : null}
      <label className="block">
        <span className={labelStyle}>Language of our messages</span>
        <select className={inputStyle} value={language} onChange={(e) => setLanguage(e.target.value as 'bn' | 'en')}>
          <option value="bn">বাংলা</option>
          <option value="en">English</option>
        </select>
      </label>

      {newPhone && sent ? (
        <>
          <p className="text-sm text-gray-600">{sent.message}</p>
          <CodeField value={phoneCode} onChange={setPhoneCode} testCode={sent.testCode} onSendAgain={() => sendCode().catch(say)} />
        </>
      ) : null}
      {newPhone || newEmail ? (
        <PasswordField
          label="Your password, because the phone number and the email address sign you in"
          className={inputStyle}
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
        />
      ) : null}
      <button
        className="tap-target rounded-lg bg-ironman-red px-4 py-2 font-semibold text-white disabled:opacity-60"
        type="submit"
        disabled={saving}
      >
        {saving ? 'Please wait…' : newPhone && !sent ? 'Send a code to the new number' : 'Save profile'}
      </button>
    </form>
  )
}

function PasswordForm() {
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    try {
      await apiFetch('/users/me/password', { method: 'PUT', body: { currentPassword, newPassword } })
      toast.success('Password updated. All other phones and browsers are signed out.')
      setCurrentPassword('')
      setNewPassword('')
      if (user) setUser({ ...user, passwordFromOffice: false })
    } catch (err) {
      say(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <h3 id="password" className="scroll-mt-4 text-lg font-bold text-ironman-navy">Change password</h3>
      <form className="mt-3 space-y-3" onSubmit={submit}>
        <PasswordField
          label="Current password"
          className={inputStyle}
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
        />
        <PasswordField
          label="New password"
          className={inputStyle}
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          minLength={8}
          required
        />
        <button
          type="submit"
          disabled={saving}
          className="tap-target rounded-lg bg-ironman-navy px-4 py-2 font-semibold text-white disabled:opacity-60"
        >
          {saving ? 'Updating…' : 'Update password'}
        </button>
      </form>
    </>
  )
}

function SignIns() {
  const [sessions, setSessions] = useState<SessionResponse[]>([])

  useEffect(() => {
    apiFetch<SessionResponse[]>('/users/me/sessions').then(setSessions).catch(say)
  }, [])

  async function endOthers() {
    try {
      await apiFetch('/users/me/sessions', { method: 'DELETE' })
      setSessions((current) => current.filter((session) => session.thisOne))
      toast.success('All other phones and browsers are signed out.')
    } catch (err) {
      say(err)
    }
  }

  return (
    <>
      <MessagesOnPhone />
      <h3 className="text-lg font-bold text-ironman-navy">Where you are signed in</h3>
      <ul className="mt-3 space-y-2">
        {sessions.map((session) => (
          <li key={session.id} className="rounded-lg bg-ironman-navy-50 px-3 py-2 text-sm">
            <p className="font-semibold text-ironman-navy">
              {session.device ?? 'Unknown phone or browser'}
              {session.thisOne ? ' (this one)' : ''}
            </p>
            <p className="text-xs text-gray-600">Last used {dateAndTime(session.lastUsedAt)}</p>
          </li>
        ))}
      </ul>
      {sessions.length > 1 ? (
        <button
          type="button"
          onClick={() => void endOthers()}
          className="tap-target mt-3 rounded-lg border border-ironman-red px-4 py-2 text-sm font-semibold text-ironman-red"
        >
          Sign out everywhere else
        </button>
      ) : null}
    </>
  )
}
