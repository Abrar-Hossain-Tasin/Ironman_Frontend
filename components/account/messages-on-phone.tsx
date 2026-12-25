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
    if (!isOn) toast.error('Android does not ask a second time. Please open the settings of the phone: Apps, IRONMAN Laundry, Notifications.')
  }

  if (!state) return null
  return (
    <section className="card p-5 sm:p-6" aria-label="Messages on this phone">
      <h2 className="heading">Messages on this phone</h2>
      <p className="mt-1 text-sm text-muted">{state === 'on' ? 'They are on. News about your orders and visits ring on this phone.' : 'They are off. You find everything at the bell, and what is urgent comes by SMS.'}</p>
      {state === 'off' ? (
        <button type="button" className={`${plainButton} mt-3`} onClick={() => void switchOn()}>
          Switch on
        </button>
      ) : null}
    </section>
  )
}
