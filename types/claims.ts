import type { CashMan } from '@/types/money'
import type { IssueStatus, IssueType, PhotoResponse, PieceNote, StopResponse } from '@/types'

export type ClaimSolution = 'repair' | 'replacement' | 'exchange' | 'money' | 'nothing'

/** A report about an order, or a piece that counts as lost. */
export type IssueResponse = {
  id: string
  orderId: string
  orderNumber: string
  /** Null: nobody found the piece in time. */
  reportedBy: string | null
  type: IssueType
  /** The line of the order with this piece. */
  itemId: string | null
  /** "Suit, Dry Clean" */
  piece: string | null
  description: string
  photos: PhotoResponse[]
  status: IssueStatus
  /** The most that is paid for this piece, and the price of the work, which comes on top. */
  limit: number | null
  work: number | null
  customerPrice: number | null
  ageMonths: number | null
  createdAt: string
  answerDueAt: string
  solution: ClaimSolution | null
  amount: number | null
  answer: string | null
  answeredAt: string | null
  paid: number | null
  /** Why the answer does not count any more, for example because the piece was found. */
  withdrawn: string | null
  /** What the office has asked about it, the first one first. Who asked, only for the office. */
  questions: { id: string; question: string; askedBy: string | null; askedAt: string; answer: string | null; answeredAt: string | null }[]
  office: {
    customer: string
    phone: string
    deliveredAt: string | null
    answeredBy: string | null
    proposal: ClaimSolution | null
    proposedAmount: number | null
    proposedAnswer: string | null
    proposedBy: string | null
    proposedAt: string | null
    pieces: { note: PieceNote; lost: boolean; people: { id: string; name: string; what: string }[] }[]
  } | null
}

export type PayCut = {
  id: string
  workerId: string
  worker: string
  orderId: string | null
  /** "Suit, Dry Clean, IRN-..." or "Money of 24 Dec 2026" */
  about: string
  loss: number
  record: string
  openedBy: string
  shownAt: string
  answer: string | null
  answeredAt: string | null
  /** Null: not decided yet. 0: nothing is cut. */
  cut: number | null
  decision: string | null
  decidedBy: string | null
  decidedAt: string | null
}

export type DecisionsResponse = {
  payLater: { orderId: string; orderNumber: string; customer: string; phone: string; due: number; question: string; askedBy: string; askedAt: string }[]
  claims: IssueResponse[]
  cuts: PayCut[]
  /** Whose envelopes had too little in them. */
  cash: CashMan[]
}

export type Problem = {
  kind: string
  orderId: string | null
  orderNumber: string | null
  customer: string | null
  phone: string | null
  piece: string | null
  person: string | null
  /** The person is the customer: somebody has to call. */
  isCustomer: boolean
  since: string
  /** So much is missing in an envelope. Below 0: so much is too much. */
  amount: number | null
  /** The next visit of an order that is late. */
  visit: Pick<StopResponse, 'kind' | 'day' | 'startsAt' | 'endsAt'> | null
}
