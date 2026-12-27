import { ListChecks, ShieldCheck, Tag, Truck } from 'lucide-react'

// Only what the shop really does. Figures and reviews come in here when there are real ones
export const promises = [
  { title: 'Pickup and return', text: 'At your door, at a time that suits you', icon: Truck },
  { title: 'Verified count', text: 'Items are counted with you and confirmed by you', icon: ListChecks },
  { title: 'Transparent pricing', text: 'You see the full price before you book', icon: Tag },
  { title: 'Item protection', text: 'We compensate for loss or damage, up to the limit shown when you book', icon: ShieldCheck }
]
