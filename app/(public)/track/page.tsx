import { Suspense } from 'react'
import type { Metadata } from 'next'
import { PublicPage } from '@/components/layout/public-page'
import { PublicTracker } from '@/components/orders/public-tracker'

export const metadata: Metadata = {
  title: 'Where is my order? · IRONMAN Laundry',
  description: 'See where your order at IRONMAN Laundry is, with its number and your phone number.'
}

export default function TrackPage() {
  return (
    <PublicPage title="Where is my order?" text="You need the order number and the phone number that you gave us when you booked.">
      <Suspense>
        <PublicTracker />
      </Suspense>
    </PublicPage>
  )
}
