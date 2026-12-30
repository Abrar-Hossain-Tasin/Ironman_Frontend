// The same shapes as com.ironman.dto.money in the backend.
import type { PaidWith, RoleName } from '@/types'

/** The code in the list of the shop. Only 'wage', 'shortage' and 'other' are always there. */
export type ExpenseKind = string
export type MoneyPlace = 'delivery_man' | 'envelope' | 'shop_cash' | 'bkash_not_checked' | 'bkash' | 'paid_out' | 'owner' | 'surplus'

export type EnvelopeResponse = {
  id: string
  manId: string
  man: string
  day: string
  closedAt: string
  /** What stood on the name, with what a phone reported later. */
  expected: number
  /** The part of it that was open from earlier envelopes. */
  before: number
  /** What was written on it. */
  amount: number
  handedTo: 'box' | 'accounts'
  note: string | null
  counted: number | null
  countedBy: string | null
  countedAt: string | null
  /** Counted less expected. Null before the count. */
  difference: number | null
  /** Another amount than expected, and nobody has explained it. */
  red: boolean
  explanation: string | null
  explainedBy: string | null
  /** What the delivery man says about the difference. */
  answer: string | null
  corrected?: CorrectedCount | null
}

export type MyCashResponse = {
  expected: number
  change: number
  before: number
  /** Who gave the change, and when. */
  given: TransferResponse[]
  lines: { orderId: string; orderNumber: string; paidBy: string; amount: number; at: string; toCheck: boolean }[]
  /** Taken off by the office since the last envelope. */
  removed?: { orderId: string; orderNumber: string; amount: number; at: string; reason: string }[]
  envelopes: EnvelopeResponse[]
}

/** The count was typed wrong first. */
export type CorrectedCount = { first: number; by: string; at: string; reason: string }

export type PlaceResponse = { place: MoneyPlace; personId: string | null; person: string | null; amount: number }

export type CashMan = { id: string; name: string; onName: number; change: number; before: number }

export type DayToClose = {
  day: string
  envelopes: EnvelopeResponse[]
  withoutEnvelope: { manId: string; man: string; amount: number }[]
  bkashToCheck: number
  /** What has to be done before the day can be closed. */
  stillOpen: string[]
  canClose: boolean
}

export type TransferResponse = { id: string; from: MoneyPlace; to: MoneyPlace; person: string | null; amount: number; reason: string; madeBy: string; at: string }

export type CashOfficeResponse = { days: DayToClose[]; places: PlaceResponse[]; men: CashMan[]; usualChange: number; transfers: TransferResponse[] }

export type ExpenseResponse = {
  id: string
  kind: ExpenseKind
  kindName: string
  kindNameBn: string
  description: string
  amount: number
  paidFrom: MoneyPlace
  takenBy: string
  from: string | null
  until: string | null
  paidBy: string
  at: string
  day: string
  /** Why it does not count any more. */
  struck: string | null
  struckBy: string | null
}

export type StaffName = { id: string; name: string }

/** receivedAt: "I got it". notReceived: "I did not get it", with the words. */
export type WagePaid = { id: string; from: string; until: string; amount: number; at: string; paidBy: string; receivedAt: string | null; notReceived: string | null }

export type WageResponse = {
  personId: string
  name: string
  roles: RoleName[]
  /** Ironers only: what the packer accepted, times the rates, and what is not paid yet. */
  pieces: number | null
  earned: number | null
  withoutRate: number
  /** What the owner decided in these days to cut. */
  cut: number
  left: number | null
  paid: WagePaid[]
}

export type RefundResponse = {
  id: string
  orderId: string
  orderNumber: string
  customer: string
  amount: number
  method: PaidWith
  status: 'pending' | 'processed' | 'failed'
  /** The number of bKash, or who signed for the cash. */
  proof: string | null
  reason: string
  paidBy: string | null
  at: string
  struck: string | null
}

export type CreditResponse = {
  id: string
  customer: string
  amount: number
  reason: string
  expiresOn: string
  state: 'open' | 'used' | 'ended' | 'struck_out'
  fromOrderId: string | null
  fromOrder: string | null
  usedOn: string | null
  usedAmount: number | null
  givenBy: string | null
  givenAt: string
  struck: string | null
  struckAt: string | null
  /** Only for the office. */
  struckBy: string | null
}

export type ToGiveBack = { orderId: string; orderNumber: string; customer: string; phone: string | null; amount: number; cancelled: boolean; bkash: string | null; cost: number; paid: number; claim: string | null }

/** What the owner has decided for a lost or damaged piece, and is not paid yet. */
export type ToPay = { issueId: string; orderId: string; orderNumber: string; customer: string; phone: string; piece: string; amount: number; bkash: string | null }

export type RefundsResponse = { toGiveBack: ToGiveBack[]; toPay: ToPay[]; refunds: RefundResponse[]; credits: CreditResponse[] }

export type BackResponse = {
  refunds: RefundResponse[]
  credits: CreditResponse[]
  /** Only for somebody who has one: the most for an order, and what is left of it for this one. */
  creditLimit: { most: number; left: number } | null
}

export type MoneyDayResponse = {
  day: string
  /** False: the figures are not checked yet. */
  closed: boolean
  cash: number
  bkash: number
  notChecked: number
  refunds: number
  wages: number
  spent: number
  /** Taken in, less refunds and expenses. Before salaries and rent, so it is not the profit. */
  left: number
  due: { state: 'brought' | 'later' | 'in_work'; orders: number; amount: number }[]
  places: PlaceResponse[]
  envelopes: EnvelopeResponse[]
  men: CashMan[]
  expenses: ExpenseResponse[]
  refundList: RefundResponse[]
  credits: CreditResponse[]
  openDays: string[]
}
