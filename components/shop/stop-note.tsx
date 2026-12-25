import type { ShopOrder } from '@/types'

const words = {
  count: ['Stop! The customer cancels.', 'Do nothing more with it. The shift lead counts what is finished.'],
  wait: ['Stopped.', 'It is counted. The customer has to say yes to the cost, so do nothing with it now.'],
  pack: ['Cancelled.', 'Pack everything as it is, also what is not finished.']
}

/** Stands on every list of the shop, so that nobody goes on with work that nobody pays. */
export function StopNote({ order }: { order: Pick<ShopOrder, 'stopped'> }) {
  if (!order.stopped) return null
  const [title, text] = words[order.stopped]
  return (
    <p className="mt-3 rounded-lg border-2 border-ironman-red bg-ironman-red-50 px-3 py-2 text-ironman-navy">
      <strong className="text-lg text-ironman-red">{title}</strong> {text}
    </p>
  )
}
