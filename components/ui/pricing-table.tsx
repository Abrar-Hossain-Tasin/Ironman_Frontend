import type { ClothingType, PricingCell, ServiceCategory } from '@/types'
import { formatBdt } from '@/lib/utils'
import { Icon } from '@/components/ui/icon'

type PricingTableProps = {
  categories: ServiceCategory[]
  clothingTypes: ClothingType[]
  pricing: PricingCell[]
  /** For the office: a tap on a field. */
  onChoose?: (clothingTypeId: string, serviceCategoryId: string) => void
}

export function PricingTable({ categories, clothingTypes, pricing, onChoose }: PricingTableProps) {
  const lookup = new Map(pricing.map((cell) => [`${cell.clothingTypeId}:${cell.serviceCategoryId}`, cell]))

  return (
    <div className="overflow-x-auto rounded-lg border border-ironman-navy-100 bg-white shadow-soft">
      <table className="min-w-[780px] w-full border-collapse text-sm">
        <thead className="bg-ironman-navy text-white">
          <tr>
            <th className="sticky left-0 bg-ironman-navy px-4 py-4 text-left font-semibold">Clothing</th>
            {categories.map((category) => (
              <th key={category.id} className="px-4 py-4 text-center font-semibold">
                {category.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {clothingTypes.map((clothing, index) => (
            <tr key={clothing.id} className={index % 2 === 0 ? 'bg-white' : 'bg-ironman-navy-50'}>
              <th className={`sticky left-0 px-4 py-4 text-left font-semibold text-ironman-navy ${index % 2 === 0 ? 'bg-white' : 'bg-ironman-navy-50'}`}>
                <span className="inline-flex items-center gap-2">
                  <Icon name={clothing.icon ?? 'Shirt'} className="h-4 w-4 text-ironman-red" aria-hidden />
                  {clothing.name}
                </span>
              </th>
              {categories.map((category) => {
                const cell = lookup.get(`${clothing.id}:${category.id}`)
                const price = cell ? formatBdt(cell.price) : <span className="text-gray-400">-</span>
                return (
                  <td key={category.id} className="px-4 py-4 text-center font-semibold text-ironman-navy">
                    {onChoose ? (
                      <button
                        type="button"
                        onClick={() => onChoose(clothing.id, category.id)}
                        aria-label={`Change ${clothing.name}, ${category.name}`}
                        className="tap-target focus-ring w-full rounded-lg px-2 hover:bg-ironman-red-50"
                      >
                        {price}
                      </button>
                    ) : (
                      price
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
