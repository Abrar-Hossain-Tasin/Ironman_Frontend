import Link from 'next/link'
import type { ReactNode } from 'react'
import { MessageBadge } from '@/components/ui/status-badge'
import { momentText } from '@/lib/days'
import { localPhone } from '@/lib/utils'
import type { MessageResponse, MessageWay } from '@/types'

export const wayNames: Record<MessageWay, string> = { push: 'App', sms: 'SMS', email: 'E-mail', call: 'Call' }

/** One message with its whole text, and what became of it. */
export function MessageLine({ message, withOrder = false, children }: { message: MessageResponse; withOrder?: boolean; children?: ReactNode }) {
  const byPhone = message.way === 'sms' || message.way === 'call'
  return (
    <li className="py-3 text-sm text-gray-700">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <p className="font-semibold text-ironman-navy">
          {message.person}
          <span className="font-normal text-gray-600">
            , {wayNames[message.way]}
            {message.sendTo ? (
              <>
                {', '}
                {byPhone ? (
                  <a href={`tel:${message.sendTo}`} className="font-semibold text-ironman-red">
                    {localPhone(message.sendTo)}
                  </a>
                ) : (
                  <span className="break-all">{message.sendTo}</span>
                )}
              </>
            ) : null}
          </span>
        </p>
        <MessageBadge message={message} />
      </div>
      <p className="mt-1 whitespace-pre-line" translate="no">
        {message.title ? <strong className="font-semibold" translate="no">{message.title}. </strong> : null}
        {message.body}
      </p>
      <p className="mt-1 text-xs text-gray-600">
        {momentText(message.createdAt)}
        {withOrder && message.orderId ? (
          <>
            ,{' '}
            <Link href={`/admin/orders/${message.orderId}`} className="font-semibold text-ironman-red">
              {message.orderNumber}
            </Link>
          </>
        ) : null}
        {message.toldBy ? `, told by ${message.toldBy}` : ''}
        {message.lastError && message.state !== 'done' ? `, tried ${message.attempts} times` : ''}
      </p>
      {children}
    </li>
  )
}
