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
    <div className="mb-6">
      <h3 className="text-lg font-bold text-ironman-navy">Messages on this phone</h3>
      <p className="mt-1 text-sm text-gray-700">{state === 'on' ? 'They are on. News about your orders and visits ring on this phone.' : 'They are off. You find everything at the bell, and what is urgent comes by SMS.'}</p>
      {state === 'off' ? (
        <button type="button" className={`${plainButton} mt-3`} onClick={() => void switchOn()}>
          Switch on
        </button>
      ) : null}
    </div>
  )
}
