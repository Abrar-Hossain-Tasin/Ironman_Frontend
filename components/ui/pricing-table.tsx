import { ClothIcon } from '@/components/ui/cloth-icon'
import { formatBdt } from '@/lib/utils'
import type { ClothingType, PricingCell, ServiceCategory } from '@/types'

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
    <div className="card overflow-hidden">
      <div className="overflow-x-auto px-2 sm:px-5">
        <table className="w-full min-w-[680px]">
          <thead>
            <tr className="border-b border-line text-sm text-muted">
              <th className="sticky left-0 bg-surface px-3 py-4 text-left">Clothing</th>
              {categories.map((category) => (
                <th key={category.id} className="px-3 py-4 text-right">
                  {category.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="lines">
            {clothingTypes.map((clothing) => (
              <tr key={clothing.id}>
                <th className="sticky left-0 bg-surface px-3 py-3 text-left">
                  <span className="flex items-center gap-3">
                    <ClothIcon name={clothing.name} className="h-5 w-5 flex-none text-ironman-red" />
                    {clothing.name}
                  </span>
                </th>
                {categories.map((category) => {
                  const cell = lookup.get(`${clothing.id}:${category.id}`)
                  const price = cell ? formatBdt(cell.price) : <span className="text-muted">–</span>
                  return (
                    <td key={category.id} className="px-3 py-2 text-right">
                      {onChoose ? (
                        <button type="button" onClick={() => onChoose(clothing.id, category.id)} aria-label={`Change ${clothing.name}, ${category.name}`} className="btn-plain whitespace-nowrap px-3">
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
    </div>
  )
}
