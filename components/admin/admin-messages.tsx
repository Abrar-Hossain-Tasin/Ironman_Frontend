'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { MessageLine, wayNames } from '@/components/admin/message-line'
import { Field, inputStyle, plainButton } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { dayText, today } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import type { MessagesResponse } from '@/types'

const card = 'rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft'
const FIRST = 50

/** First the people whom somebody has to call, then everything that went out on one day. */
export function AdminMessages() {
  const [day, setDay] = useState(today())
  const [data, setData] = useState<MessagesResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [room, setRoom] = useState(FIRST)
  const { busy, run } = useAction()

  const load = useCallback(async () => {
    try {
      setData(await apiFetch<MessagesResponse>(`/admin/messages?day=${day}`))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The messages could not be loaded.')
    }
  }, [day])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30)

  const found = useMemo(() => {
    const words = search.trim().toLowerCase()
    return (data?.messages ?? []).filter((message) =>
      [message.person, message.orderNumber, message.sendTo, message.title, message.body, wayNames[message.way]].some((text) => text?.toLowerCase().includes(words))
    )
  }, [data, search])

  function told(id: string) {
    void run(async () => {
      try {
        await apiFetch(`/admin/messages/${id}/told`, { method: 'PUT' })
      } finally {
        await load()
      }
    }, 'Saved')
  }

  if (!data) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={6} />

  return (
    <div className="space-y-6">
      {data.notLive.length > 0 ? (
        <p className="rounded-lg border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-900">
          <strong>Not live yet: {data.notLive.map((way) => wayNames[way]).join(', ')}.</strong> These messages are only written down here. Nobody gets them, except at the bell on
          the website.
        </p>
      ) : null}

      {data.toDo.length > 0 ? (
        <section className={card} aria-label="People to call">
          <h2 className="text-lg font-bold text-ironman-navy">Please call ({data.toDo.length})</h2>
          <p className="text-sm text-gray-600">They want calls, or a message did not arrive after five tries.</p>
          <ul className="mt-1 divide-y divide-ironman-navy-100">
            {data.toDo.map((message) => (
              <MessageLine key={message.id} message={message} withOrder>
                <button type="button" className={`${plainButton} mt-2`} disabled={busy} onClick={() => told(message.id)}>
                  I told {message.person}
                </button>
              </MessageLine>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={card} aria-label="Messages of the day">
        <h2 className="text-lg font-bold text-ironman-navy">
          {dayText(day)}: {found.length === 1 ? '1 message' : `${found.length} messages`}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[auto_1fr]">
          <Field label="Day">
            <input type="date" className={inputStyle} value={day} max={today()} onChange={(event) => event.target.value && setDay(event.target.value)} />
          </Field>
          <Field label="Find a person, an order or a word">
            <input
              className={inputStyle}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setRoom(FIRST)
              }}
            />
          </Field>
        </div>
        {found.length === 0 ? <p className="mt-4 text-gray-600">No messages.</p> : null}
        <ul className="mt-2 divide-y divide-ironman-navy-100">
          {found.slice(0, room).map((message) => (
            <MessageLine key={message.id} message={message} withOrder />
          ))}
        </ul>
        {found.length > room ? (
          <button type="button" className={`${plainButton} mt-3`} onClick={() => setRoom(room + FIRST)}>
            Show more
          </button>
        ) : null}
      </section>
    </div>
  )
}
