'use client'

import { useCallback, useEffect, useState } from 'react'
import { MessageLine } from '@/components/admin/message-line'
import { apiFetch } from '@/lib/api'
import { useRefresh } from '@/lib/use-refresh'
import type { MessageResponse } from '@/types'

/** What was told about this order, and to whom. Two people in the office can give the same answer. */
export function OrderMessages({ orderId, customer, state }: { orderId: string; customer: string; /** Of the order. With another one a message has gone out, so the list is asked again. */ state: string }) {
  const [messages, setMessages] = useState<MessageResponse[]>([])
  const [all, setAll] = useState(false)

  const load = useCallback(async () => {
    await apiFetch<MessageResponse[]>(`/admin/orders/${orderId}/messages`).then(setMessages, () => {})
  }, [orderId])

  useEffect(() => {
    void load()
  }, [load, state])
  useRefresh(load, 30)

  const shown = messages.filter((message) => all || message.role === 'customer')
  return (
    <section className="card p-5 sm:p-6" aria-label="Messages">
      <h2 className="heading">Messages</h2>
      <label className="tap-target flex items-center gap-3 text-sm text-muted">
        <input type="checkbox" checked={all} onChange={(event) => setAll(event.target.checked)} />
        Include messages to staff
      </label>
      {shown.length === 0 ? <p className="mt-2 text-sm text-muted">{all ? 'No messages.' : `No message went to ${customer}.`}</p> : null}
      <ul className="lines mt-1">
        {shown.map((message) => (
          <MessageLine key={message.id} message={message} />
        ))}
      </ul>
    </section>
  )
}
