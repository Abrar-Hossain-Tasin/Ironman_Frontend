import { Suspense } from 'react'
import type { Metadata } from 'next'
import { OwnText } from '@/components/own-text'
import { PublicPage } from '@/components/layout/public-page'
import { PublicTracker } from '@/components/orders/public-tracker'

export const metadata: Metadata = {
  title: 'Track your order',
  description: 'Check the status of your order with your order number and phone number.'
}

export default function TrackPage() {
  return (
    <PublicPage title="Track your order" text={<OwnText of="track.text" />}>
      <Suspense>
        <PublicTracker />
      </Suspense>
    </PublicPage>
  )
}
