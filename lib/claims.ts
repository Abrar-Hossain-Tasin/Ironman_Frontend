import type { ClaimSolution, Problem } from '@/types/claims'
import type { IssueType } from '@/types'

export const issueNames: Record<IssueType, string> = {
  damage: 'Damaged',
  missing: 'Missing',
  wrong_item: 'Not my piece',
  late: 'Too late',
  other: 'Something else'
}

export const solutionNames: Record<ClaimSolution, string> = {
  repair: 'We repair it',
  replacement: 'We buy a new one',
  exchange: 'We exchange it',
  money: 'We pay for it',
  nothing: 'We cannot accept it'
}

/** One of these is about a single piece, so the page asks which one. */
export function needsPiece(type: IssueType) {
  return type === 'damage' || type === 'missing' || type === 'wrong_item'
}

type ProblemKind = {
  title: string
  todo: string
  href: (orderId: string | null) => string
  /** Who has to do something, if it is not the person that the backend names. */
  who?: (problem: Problem) => string
  /** The line above the list says already who does it. */
  oneDoesIt?: boolean
}

const orderPage = (id: string | null) => (id ? `/admin/orders/${id}` : '/admin/orders')

/** What stands in the list of problems, in the order in which it hurts. */
export const problemKinds: Record<string, ProblemKind> = {
  late: { title: 'Late, or it will be', todo: 'Call the customer before they call us', href: orderPage },
  claim: { title: 'Report without an answer', todo: 'Propose an answer, the owner decides', href: () => '/admin/issues', who: (one) => (one.isCustomer || !one.person ? 'Operations admin: propose' : `Owner: decide. ${one.person} has proposed`) },
  missing_piece: { title: 'Piece is missing', todo: 'Look for it. After 48 hours it counts as lost', href: orderPage },
  waiting_for_cancel_yes: { title: 'Stopped, no yes yet', todo: 'Tell the customer the cost', href: orderPage },
  found_not_told: { title: 'Found during the work', todo: 'Call the customer, then write down what you said', href: orderPage },
  stain_without_answer: { title: 'Question about a stain', todo: 'Call the customer for a yes or no', href: orderPage },
  counts_differ: { title: 'Counts differ', todo: 'Ask the customer and both people who counted', href: orderPage },
  nobody_home: { title: 'Nobody was home', todo: 'Agree on a new time', href: orderPage },
  not_paid: { title: 'Parcel came back, not paid', todo: 'Agree on the payment and a new time', href: orderPage },
  delivered_not_paid: { title: 'Brought back, not paid', todo: 'Call the customer', href: orderPage },
  asks_pay_later: { title: 'May pay later?', todo: 'The owner answers', href: orderPage },
  customer_to_call: { title: 'Customer to call', todo: 'No message has reached this customer', href: () => '/admin/messages' },
  message_not_sent: { title: 'Message not sent', todo: 'Tell the customer by phone', href: () => '/admin/messages' },
  compensation_to_pay: { title: 'Decided, not paid yet', todo: 'The accounts admin pays it', href: orderPage, oneDoesIt: true },
  money_to_give_back: { title: 'Money to give back', todo: 'The accounts admin pays it', href: orderPage, oneDoesIt: true },
  cash_difference: { title: 'Money of an evening does not match', todo: 'The accounts admin writes down why', href: () => '/admin/problems' },
  cash_to_check: { title: 'Payment that did not fit', todo: 'The accounts admin looks at it', href: orderPage },
  cut_to_decide: { title: 'Cut from a pay', todo: 'The owner decides', href: () => '/admin/problems' },
  stop_was_moved: { title: 'Tap for a visit that was moved', todo: 'Look at the page Phones', href: () => '/admin/phones' },
  not_possible: { title: 'Tap that did not fit', todo: 'Look at the page Phones', href: () => '/admin/phones' },
  total_differs: { title: 'Phone showed another total', todo: 'Look at the page Phones', href: () => '/admin/phones' }
}

/** "2 years, 3 months" */
export function ageText(months: number) {
  const years = Math.floor(months / 12)
  const rest = months % 12
  return [years ? `${years} ${years === 1 ? 'year' : 'years'}` : '', rest || !years ? `${rest} ${rest === 1 ? 'month' : 'months'}` : ''].filter(Boolean).join(', ')
}
