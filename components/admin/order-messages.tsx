'use client'

import { useCallback, useEffect, useState } from 'react'
import { MessageLine } from '@/components/admin/message-line'
import { apiFetch } from '@/lib/api'
import { useRefresh } from '@/lib/use-refresh'
import type { MessageResponse } from '@/types'

/** What was told about this order, and to whom. Two people in the office can give the same answer. */
export function OrderMessages({ orderId, customer }: { orderId: string; customer: string }) {
  const [messages, setMessages] = useState<MessageResponse[]>([])
  const [all, setAll] = useState(false)

  const load = useCallback(async () => {
    await apiFetch<MessageResponse[]>(`/admin/orders/${orderId}/messages`).then(setMessages, () => {})
  }, [orderId])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30)

  const shown = messages.filter((message) => all || message.role === 'customer')
  return (
    <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft" aria-label="Messages">
      <h2 className="font-bold text-ironman-navy">Messages</h2>
      <label className="mt-2 flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={all} onChange={(event) => setAll(event.target.checked)} />
        Also those to our own people
      </label>
      {shown.length === 0 ? <p className="mt-2 text-sm text-gray-600">{all ? 'No messages.' : `No message went to ${customer}.`}</p> : null}
      <ul className="mt-1 divide-y divide-ironman-navy-100">
        {shown.map((message) => (
          <MessageLine key={message.id} message={message} />
        ))}
      </ul>
    </section>
  )
}
