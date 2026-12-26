'use client'

import { useEffect, useState } from 'react'
import { toast } from '@/lib/toast'
import { plainButton } from '@/components/ui/form'
import { messagesOnPhone, switchOnMessages } from '@/lib/push'

/** Only in the app: whoever said no to Android's question by mistake finds it here again. */
export function MessagesOnPhone() {
  const [state, setState] = useState<'on' | 'off' | null>(null)

  useEffect(() => {
    messagesOnPhone().then(setState, () => {})
  }, [])

  async function switchOn() {
    const isOn = await switchOnMessages()
    setState(isOn ? 'on' : 'off')
    if (!isOn) toast.error('Notifications are blocked on this phone. Please turn them on in the phone settings: Apps, IRONMAN Laundry, Notifications.')
  }

  if (!state) return null
  return (
    <section className="card p-5 sm:p-6" aria-label="Notifications on this phone">
      <h2 className="heading">Notifications on this phone</h2>
      <p className="mt-1 text-sm text-muted">{state === 'on' ? 'Notifications are on. This phone will alert you to updates about your orders and visits.' : 'Notifications are off. You can find all updates under the bell icon, and urgent ones are sent by SMS.'}</p>
      {state === 'off' ? (
        <button type="button" className={`${plainButton} mt-3`} onClick={() => void switchOn()}>
          Switch on
        </button>
      ) : null}
    </section>
  )
}
