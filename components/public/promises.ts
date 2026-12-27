import { ListChecks, ShieldCheck, Tag, Truck } from 'lucide-react'
import { useIsShown } from '@/components/own-text'

// Only what the shop really does. Figures and reviews come in here when there are real ones
const promises = [
  { title: 'promises.1.title', text: 'promises.1.text', icon: Truck },
  { title: 'promises.2.title', text: 'promises.2.text', icon: ListChecks },
  { title: 'promises.3.title', text: 'promises.3.text', icon: Tag },
  { title: 'promises.4.title', text: 'promises.4.text', icon: ShieldCheck }
] as const

/** The ones that the office shows. The words are in lib/site-texts.ts. */
export function usePromises() {
  const isShown = useIsShown()
  return promises.filter((_, index) => isShown(`promises.${index + 1}`))
}
