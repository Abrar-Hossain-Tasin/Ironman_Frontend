'use client'

import Link from 'next/link'
import { useEffect, useState, type FormEvent } from 'react'
import { Send } from 'lucide-react'
import { Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { apiFetch } from '@/lib/api'
import { toast } from '@/lib/toast'
import { useAction } from '@/lib/use-action'
import type { RoleName } from '@/types'

type Audience = { value: string; label: string; description: string }

const audiences: Audience[] = [
  { value: 'all', label: 'Everyone', description: 'All active users — customers and staff' },
  { value: 'customer', label: 'Customers', description: 'Only customers' },
  { value: 'delivery_man', label: 'Delivery men', description: 'Pickup & delivery staff' },
  { value: 'shift_lead', label: 'Shift leads', description: 'They pass messages on to washers who have no screen' },
  { value: 'washer', label: 'Washers', description: 'Only those with their own screen can read it' },
  { value: 'stain_expert', label: 'Stain experts', description: 'Stains, delicate fabrics, dry cleaning' },
  { value: 'ironer', label: 'Ironers', description: 'Iron station only' },
  { value: 'packer', label: 'Packers', description: 'Final check and packing' }
]

/** A message to everybody who has an account. News for people who only look at the website are on the page "Landing page". */
export function AdminBroadcasts() {
  const [audience, setAudience] = useState('all')
  const [ownRoles, setOwnRoles] = useState<RoleName[]>([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [isSure, setIsSure] = useState(false)
  const { busy, run } = useAction()
  // The roles that the owner made stand behind the others, under the name that the owner gave them
  const all: Audience[] = [...audiences, ...ownRoles.map((role) => ({ value: role.key, label: role.name ?? '', description: '' }))]
  const to = all.find((one) => one.value === audience)?.label

  useEffect(() => {
    apiFetch<RoleName[]>('/admin/notifications/roles').then((roles) => setOwnRoles(roles.filter((role) => role.name)), () => {})
  }, [])

  function ask(event: FormEvent) {
    event.preventDefault()
    if (title.trim().length < 3 || body.trim().length < 5) toast.error('The title or message is too short.')
    else setIsSure(true)
  }

  function send() {
    void run(async () => {
      const sent = await apiFetch<{ message: string }>('/admin/notifications/broadcast', {
        method: 'POST',
        body: { title: title.trim(), body: body.trim(), role: audience === 'all' ? null : audience }
      })
      toast.success(sent.message)
      setTitle('')
      setBody('')
      setIsSure(false)
    })
  }

  return (
    <form className="card max-w-3xl space-y-5 p-5 sm:p-6" onSubmit={ask}>
      <div>
        <p className="text-muted">Every recipient sees it under the bell icon and also receives an email if they have an address on file. No SMS is sent.</p>
        <p className="text-muted">
          A notice for everybody who opens the website:{' '}
          <Link href="/admin/landing" className="link">
            Landing page
          </Link>
        </p>
      </div>
      <fieldset>
        <legend className="font-bold">Audience</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {all.map((one) => (
            <button key={one.value} type="button" aria-pressed={audience === one.value} onClick={() => setAudience(one.value)} className="option">
              {one.description ? <span className="block font-bold">{one.label}</span> : <span className="block font-bold" translate="no">{one.label}</span>}
              <span className="block text-sm text-muted">{one.description || 'A role made by the owner'}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <Field label="Title">
        <input className={inputStyle} required maxLength={120} placeholder="Service notice — Friday closure" value={title} onChange={(event) => setTitle(event.target.value)} />
      </Field>
      <Field label="Message">
        <textarea
          className={inputStyle}
          required
          rows={4}
          maxLength={1000}
          placeholder="No pickups or deliveries this Friday for Eid. We'll resume Saturday morning."
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
      </Field>
      <button type="submit" className={mainButton}>
        <Send className="h-5 w-5" aria-hidden />
        Send broadcast
      </button>

      {isSure ? (
        <Modal title={`Send it to: ${to}?`} onClose={() => setIsSure(false)}>
          <p className="font-bold" translate="no">
            {title}
          </p>
          <p className="whitespace-pre-line" translate="no">
            {body}
          </p>
          <p className="note-warn mt-4 text-sm">It will be sent immediately and cannot be recalled.</p>
          <div className="mt-5 flex gap-3 sm:justify-end">
            <button type="button" onClick={() => setIsSure(false)} className={`${plainButton} flex-1 sm:flex-none`}>
              Cancel
            </button>
            <button type="button" disabled={busy} onClick={send} className={`${mainButton} flex-1 sm:flex-none`}>
              {busy ? 'Sending…' : 'Send now'}
            </button>
          </div>
        </Modal>
      ) : null}
    </form>
  )
}
