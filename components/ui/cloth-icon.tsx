import type { ComponentType } from 'react'
import { BedDouble, Footprints, House, Layers, Shirt, ShoppingBag, Sparkles, Star, WashingMachine, Waves } from 'lucide-react'
import { IronIcon } from '@/components/ui/iron-icon'
import type { WorkIconName } from '@/types/shop'

/** Drawn like the other icons. The first word that fits to the English name counts. */
const clothes: [RegExp, string][] = [
  [/pajama|pyjama/i, 'M5 5.500c0-2 14-2 14 0L21.500 21h-8L12 13l-1.500 8h-8ZM12 5c-1.500 1-2.500 2.500-2.500 4.500M12 5c1.500 1 2.500 2.500 2.500 4.500'],
  // Before the trousers, because of "Suit (coat and pant)"
  [/^(?!.*(?:salwar|shalwar|kameez|kamiz)).*(?:suit|coat|blazer|sherwani)/i, 'M8.500 3 4 5.200 2.800 19H7M15.500 3 20 5.200 21.200 19H17M7 9v12h10V9M8.500 3 12 12l3.500-9M12 12v9M14.500 16h.01'],
  [/pant|trouser|jean|short/i, 'M7.500 3h9l1 18h-4L12 9.500 10.500 21h-4ZM7.300 6.500h9.400M9 6.500c0 1.800-.700 2.700-2 3M15 6.500c0 1.800.700 2.700 2 3'],
  [/saree|sari|dress|gown|lehenga/i, 'M8.500 3h7l1 6-1.500 3L18 21H6l3-9-1.500-3ZM8.500 3c1 5 4 6.500 6.500 9 1.500 2 2 5 1.500 9'],
  [/kameez|kamiz/i, 'm9 3-4 2.500 1.500 4L8.500 9 6 21h12L15.500 9l2 .500L19 5.500 15 3c-1 3.500-5 3.500-6 0ZM7.200 17h9.600'],
  [/panjabi|punjabi|kurta|fatua/i, 'm9 3-5 3.500 2 4.500 2-1v11h8V10l2 1 2-4.500L15 3c-1 1.800-5 1.800-6 0ZM12 4.500V11'],
  [/jacket|hoodie|sweater/i, 'M9 3 4.500 5.500 2.500 17H6M15 3l4.500 2.500 2 11.500H18M6 8.500V20h12V8.500M9 3c1 2 5 2 6 0M12 4.500V20M6 17h12M8.500 12.500v2M15.500 12.500v2'],

  [/shoe|sneaker|sandal/i, 'M3 8v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-.500c0-2-2-2.700-4.500-3.300-2.500-.600-4-2.700-5-5.200l-3 1.500C7 9.300 5 9 3 8ZM3 15h18M12.300 10.800l1.500-1M14.500 12l1.200-1.300'],
  [/salwar|shalwar/i, 'M7 3h10c2.500 5.500 3 11 1.500 18h-4L12 11 9.500 21h-4C4 14 4.500 8.500 7 3ZM5.800 6.500h12.400'],
  [/orna|scarf|dupatta|shawl/i, 'M3 7.500c5-4 8 3 14.500-1v10c-6.500 4-9.500-3-14.500 1ZM17.500 8H21M17.500 11.500H21M17.500 15H21'],
  [/pillow|cushion/i, 'M4.500 6c4.500 1.500 10.500 1.500 15 0 1.500 4 1.500 8 0 12-4.500-1.500-10.500-1.500-15 0-1.500-4-1.500-8 0-12ZM16 10c.300 1.300.300 2.700 0 4'],
  [/towel|gamcha/i, 'M3 4h18M6 4v16h12V4M6 14h12M6 17h12']
]

type NamedIconProps = { name: string; className?: string }

export function ClothIcon({ name, className }: NamedIconProps) {
  const drawn = clothes.find(([word]) => word.test(name))
  if (drawn) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
        <path d={drawn[1]} />
      </svg>
    )
  }
  const Drawing = /shirt|top|blouse/i.test(name) ? Shirt : /bed|sheet/i.test(name) ? BedDouble : Layers
  return <Drawing className={className} aria-hidden />
}

const works: Record<WorkIconName, ComponentType<{ className?: string }>> = { wash: WashingMachine, wash_iron: Shirt, iron: IronIcon, dry_clean: Sparkles, steam: Waves, home: House, shoe: Footprints, bag: ShoppingBag, star: Star }

/** For the kind of work. The office has chosen the icon, and without one the English name decides. */
export function WorkIcon({ name, icon, className }: NamedIconProps & { icon?: WorkIconName }) {
  const Drawing = icon && works[icon] ? works[icon] : /dry/i.test(name) ? Sparkles : /wash.*iron/i.test(name) ? Shirt : /wash/i.test(name) ? WashingMachine : /iron/i.test(name) ? IronIcon : Waves
  return <Drawing className={className} aria-hidden />
}
