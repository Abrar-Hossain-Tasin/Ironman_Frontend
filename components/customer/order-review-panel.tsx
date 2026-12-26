'use client'

import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { Field, inputStyle, mainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { toast } from '@/lib/toast'
import { useAction } from '@/lib/use-action'
import type { OrderResponse, ReviewResponse } from '@/types'

/** How it was, for an order that is back. It is said once, and after that it only stands here. */
export function OrderReviewPanel({ order }: { order: OrderResponse }) {
  /** Nothing is shown before it is clear whether there is one. */
  const [review, setReview] = useState<ReviewResponse | 'none' | null>(null)
  const [overall, setOverall] = useState(0)
  const [service, setService] = useState(0)
  const [delivery, setDelivery] = useState(0)
  const [comment, setComment] = useState('')
  const { busy, run } = useAction()

  useEffect(() => {
    apiFetch<ReviewResponse | undefined>(`/orders/${order.id}/review`).then((found) => setReview(found ?? 'none'), () => {})
  }, [order.id])

  function save() {
    if (!overall) {
      toast.error('Please select an overall rating to continue.')
      return
    }
    void run(async () => {
      const body = { overallRating: overall, serviceRating: service || null, deliveryRating: delivery || null, comment: comment.trim() || null }
      setReview(await apiFetch<ReviewResponse>(`/orders/${order.id}/review`, { method: 'POST', body }))
    }, 'Thank you for your feedback.')
  }

  if (!review) return null

  if (review !== 'none') {
    return (
      <section className={card} aria-label="Your rating">
        <h2 className="heading">Your rating</h2>
        <ul className="lines mt-2">
          <Given label="Overall" stars={review.overallRating} />
          <Given label="Service quality" stars={review.serviceRating} />
          <Given label="Pickup and return" stars={review.deliveryRating} />
        </ul>
        {review.comment ? (
          <p className="mt-2" translate="no">
            “{review.comment}”
          </p>
        ) : null}
      </section>
    )
  }

  return (
    <section className={card} aria-label="Rate your order">
      <h2 className="heading">Rate your order</h2>
      <div className="lines mt-2">
        <Stars label="Overall" value={overall} onChange={setOverall} />
        <Stars label="Service quality" value={service} onChange={setService} />
        <Stars label="Pickup and return" value={delivery} onChange={setDelivery} />
      </div>
      <div className="mt-3">
        <Field label="Comment (optional)">
          <textarea className={`${inputStyle} min-h-20`} maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} />
        </Field>
      </div>
      <button type="button" onClick={save} disabled={busy} className={`${mainButton} mt-4`}>
        {busy ? 'Saving…' : 'Submit review'}
      </button>
    </section>
  )
}

const card = 'card p-5 sm:p-6'
const five = [1, 2, 3, 4, 5]

function Given({ label, stars }: { label: string; stars?: number | null }) {
  return stars ? (
    <li className="flex items-center justify-between gap-3 py-3">
      <span className="font-bold">{label}</span>
      <span className="flex gap-1.5" role="img" aria-label={`${stars} of 5 stars`}>
        {five.map((one) => (
          <OneStar key={one} isFull={one <= stars} />
        ))}
      </span>
    </li>
  ) : null
}

function Stars({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <div className="items-center justify-between gap-3 py-2 sm:flex" role="group" aria-label={label}>
      <span className="font-bold">{label}</span>
      {/* The first star begins where the word above it begins */}
      <span className="-ml-2.5 flex sm:ml-0">
        {five.map((stars) => (
          <button key={stars} type="button" aria-pressed={stars === value} aria-label={`${label}: ${stars} ${stars === 1 ? 'star' : 'stars'}`} onClick={() => onChange(stars === value ? 0 : stars)} className="tap-target grid place-items-center rounded-lg">
            <OneStar isFull={stars <= value} />
          </button>
        ))}
      </span>
    </div>
  )
}

const OneStar = ({ isFull }: { isFull: boolean }) => <Star className={isFull ? 'h-6 w-6 fill-ironman-red text-ironman-red' : 'h-6 w-6 text-soft-edge'} aria-hidden />
