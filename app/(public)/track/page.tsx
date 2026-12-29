import { Suspense } from 'react'
import { OwnText } from '@/components/own-text'
import { PublicPage } from '@/components/layout/public-page'
import { PublicTracker } from '@/components/orders/public-tracker'
import { pageMeta } from '@/lib/page-meta'

export const generateMetadata = pageMeta('Track your order', 'Check the status of your order with your order number and phone number.')

export default function TrackPage() {
  return (
    <PublicPage title="Track your order" text={<OwnText of="track.text" />}>
      <Suspense>
        <PublicTracker />
      </Suspense>
    </PublicPage>
  )
}
