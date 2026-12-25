'use client'

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'
import { font } from '@/lib/font'
import './globals.css'

/** When even the frame around the pages is broken. Nothing around it knows the language any more, so it says both. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error)
    console.error('Fatal error:', error)
  }, [error])

  return (
    <html lang="bn" className={font.variable}>
      <body>
        <main className="grid min-h-dvh place-items-center p-4">
          <section className="card w-full max-w-lg p-8 text-center">
            <h1 className="text-2xl font-bold">একটু সমস্যা হয়েছে</h1>
            <p className="mt-3 text-muted" translate="no" lang="en">
              Something went wrong. Please try again.
            </p>
            <button type="button" onClick={() => retry()} className="btn-main mt-6">
              আবার চেষ্টা করুন
            </button>
          </section>
        </main>
      </body>
    </html>
  )
}
