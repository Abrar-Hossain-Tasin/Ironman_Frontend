const places: Record<string, string> = {
  with_delivery_man_to_shop: 'on the way to the shop',
  sorted: 'sorting',
  cleaning: 'cleaning',
  ironing: 'ironing',
  final_check: 'the final check',
  packed: 'the packed parcels'
}

/** Where a piece was before nobody found it, and who had it. */
export const lastPlaceText = (place: string, person: string) => `Last place: ${places[place] ?? place}, ${person}.`
