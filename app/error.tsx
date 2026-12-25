'use client'

import * as Sentry from '@sentry/nextjs'
import Link from 'next/link'
import { useEffect } from 'react'
import { MessagePage } from '@/components/layout/message-page'

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error)
    console.error('Unhandled error:', error)
  }, [error])

  return (
    <MessagePage title="Something went wrong" text="It is our mistake, and we know about it. Please try again.">
      <button type="button" onClick={() => retry()} className="btn-main">
        Try again
      </button>
      <Link href="/" className="btn-plain">
        Back to home
      </Link>
    </MessagePage>
  )
}
