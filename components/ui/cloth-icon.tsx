import { BedDouble, Layers, Shirt, Sparkles, WashingMachine, Waves } from 'lucide-react'
import { IronIcon } from '@/components/ui/iron-icon'

/** Drawn like the other icons. The first word that fits to the English name counts. */
const clothes: [RegExp, string][] = [
  [/pant|trouser|pajama|jean|short/i, 'M7 3h10l1.600 18h-4.800L12 9.500 10.200 21H5.400ZM6.700 6.500h10.600'],
  [/saree|sari|dress|gown|lehenga/i, 'M8.500 3h7l1 6-1.500 3L18 21H6l3-9-1.500-3ZM8.500 3c1 5 4 6.500 6.500 9 1.500 2 2 5 1.500 9'],
  [/panjabi|punjabi|kurta|kameez|fatua/i, 'm9 3-5 3.500 2 4.500 2-1v11h8V10l2 1 2-4.500L15 3c-1 1.800-5 1.800-6 0ZM12 4.500V11'],
  [/suit|jacket|coat|blazer|sherwani/i, 'M8.500 3 4 5.200 2.800 19H7M15.500 3 20 5.200 21.200 19H17M7 9v12h10V9M8.500 3 12 12l3.500-9M12 12v9M14.500 16h.01'],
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

/** For the kind of work, also by its English name. */
export function WorkIcon({ name, className }: NamedIconProps) {
  const Drawing = /dry/i.test(name) ? Sparkles : /wash.*iron/i.test(name) ? Shirt : /wash/i.test(name) ? WashingMachine : /iron/i.test(name) ? IronIcon : Waves
  return <Drawing className={className} aria-hidden />
}
