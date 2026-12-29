/** Between these a number of the shop is nothing special. Outside the owner is asked once more, because a digit too many or too few is quickly typed. */
const usual: Record<string, [least: number, most: number]> = {
  deliveryCharge: [0, 300],
  freeDeliveryFrom: [0, 5000],
  extraTripCharge: [0, 300],
  changeAmount: [0, 5000],
  creditLimit: [0, 2000],
  creditDays: [7, 365],
  lossFactor: [2, 20],
  claimHours: [24, 168],
  answerHours: [2, 72],
  searchHours: [24, 336],
  doorWaitMinutes: [3, 30],
  refundDays: [1, 14]
}

/** Whether a number looks like a slip of the finger. "from" is what it was. */
export function isUnusual(key: string, to: number, from: number, inPercent = false) {
  const [least, most] = key === 'sameDayValue' ? [0, inPercent ? 100 : 500] : (usual[key] ?? [0, Infinity])
  if (to < least || to > most) return true
  // Ten times as much, or a tenth of it, is one digit
  return from > 0 && to > 0 && (to >= from * 10 || to * 10 <= from)
}
