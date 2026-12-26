import { Suspense } from 'react'
import type { Metadata } from 'next'
import { PublicPage } from '@/components/layout/public-page'
import { PublicTracker } from '@/components/orders/public-tracker'

export const metadata: Metadata = {
  title: 'Track your order · IRONMAN Laundry',
  description: 'Check the status of your IRONMAN Laundry order with your order number and phone number.'
}

export default function TrackPage() {
  return (
    <PublicPage title="Track your order" text="Enter your order number and the phone number you used when booking.">
      <Suspense>
        <PublicTracker />
      </Suspense>
    </PublicPage>
  )
}
