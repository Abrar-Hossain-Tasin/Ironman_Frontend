'use client'

import { useCallback, useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { LoadError } from '@/components/ui/load-error'
import { Modal } from '@/components/ui/modal'
import { Skeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import type { ReviewResponse, UserSummary } from '@/types'

/** What customers have written about orders that this delivery man brought. */
export function StaffReviews({ person, onClose }: { person: UserSummary; onClose: () => void }) {
  const [reviews, setReviews] = useState<ReviewResponse[] | null>(null)
  const [rating, setRating] = useState<number | null>(null)

  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    apiFetch<number | null>(`/admin/staff/${person.id}/rating`).then(setRating, () => {})
    await apiFetch<ReviewResponse[]>(`/admin/staff/${person.id}/reviews`).then(setReviews, (err) => setError(err instanceof Error ? err.message : 'Something went wrong'))
  }, [person.id])
  useEffect(() => {
    void load()
  }, [load])

  return (
    <Modal title={`Reviews — ${person.fullName}`} onClose={onClose}>
      {!reviews ? error ? <LoadError text={error} onRetry={load} /> : <Skeleton className="h-40 w-full" /> : null}
      {reviews?.length === 0 ? <p className="text-muted">No reviews yet.</p> : null}
      {reviews?.length && rating !== null ? (
        <p className="flex items-center gap-2 text-lg font-bold">
          <Star className="h-5 w-5 fill-ironman-red text-ironman-red" aria-hidden />
          <span>{rating.toFixed(1)} / 5</span>
          <span className="text-sm font-normal text-muted">{reviews.length === 1 ? '1 review' : `${reviews.length} reviews`}</span>
        </p>
      ) : null}
      <ul className="lines mt-2">
        {reviews?.map((review) => (
          <li key={review.id} className="py-3">
            <p className="font-bold">{review.customerName}</p>
            <p className="text-sm">
              Overall {review.overallRating}/5
              {review.serviceRating ? `, service ${review.serviceRating}/5` : ''}
              {review.deliveryRating ? `, delivery ${review.deliveryRating}/5` : ''}
            </p>
            {review.comment ? <p translate="no">“{review.comment}”</p> : null}
            <p className="text-xs text-muted">{momentText(review.createdAt)}</p>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
