import { officeOrderPage } from '@/lib/menu'
import type { ClaimSolution, IssueResponse, Problem } from '@/types/claims'
import type { IssueType, OrderItemResponse } from '@/types'

export const issueNames: Record<IssueType, string> = {
  damage: 'Damaged',
  missing: 'Missing',
  wrong_item: 'Not my item',
  late: 'Late',
  other: 'Something else'
}

export const solutionNames: Record<ClaimSolution, string> = {
  repair: 'We will repair it',
  replacement: 'We will replace it',
  exchange: 'We will exchange it',
  money: 'We will compensate you',
  nothing: 'We cannot accept this claim'
}

/** Without a piece there is nothing to accept or to refuse: a report that something was late gets words, and no "no". */
export const solutionText = (solution: ClaimSolution | null, piece: string | null) => (!piece && (solution ?? 'nothing') === 'nothing' ? 'Only an answer' : solutionNames[solution ?? 'nothing'])

const inLatin = (text: string) => text.replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))

/** The sums of money that somebody has typed into a text: "100 taka", "BDT 1,500", "৳150" or "১০০ টাকা". */
export function sumsIn(text: string) {
  const found = inLatin(text).matchAll(/(?:BDT|Tk\.?|৳)\s*(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s*(?:taka|tk\b|BDT|৳|টাকা)/gi)
  return [...found].map((one) => Number((one[1] ?? one[2]).replaceAll(',', ''))).filter((sum) => !Number.isNaN(sum))
}

/** One of these is about a single piece, so the page asks which one. */
export function needsPiece(type: IssueType) {
  return type === 'damage' || type === 'missing' || type === 'wrong_item'
}

/** All pieces of a line look the same, so one more report about it is possible as long as there is a piece that nobody has reported. The backend counts the same way. */
export function toldAbout(item: Pick<OrderItemResponse, 'id' | 'quantity' | 'pieces'>, reports: Pick<IssueResponse, 'itemId' | 'withdrawn'>[]) {
  const told = reports.filter((one) => !one.withdrawn && one.itemId === item.id).length
  return told === 0 ? 'nothing' : told >= (item.pieces ?? item.quantity) ? 'all' : 'some'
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

const orderPage = (id: string | null) => (id ? officeOrderPage(id) : '/admin/orders')

/** What stands in the list of problems, in the order in which it hurts. */
export const problemKinds: Record<string, ProblemKind> = {
  late: { title: 'Late or at risk', todo: 'Call the customer proactively', href: orderPage },
  nobody_has_it: { title: 'Visit without a delivery man', todo: 'Assign somebody on the page “Plan visits”', href: () => '/admin/assignments?who=nobody', who: () => 'Operations admin: assign' },
  claim: { title: 'Report without an answer', todo: 'Propose an answer, the owner decides', href: () => '/admin/issues', who: (one) => (one.isCustomer || !one.person ? 'Operations admin: propose an answer' : `Owner: decide. ${one.person} has proposed`) },
  missing_piece: { title: 'Missing item', todo: 'Look for it. After some time it counts as lost', href: orderPage },
  waiting_for_cancel_yes: { title: 'Stopped, awaiting approval', todo: 'Tell the customer the cost', href: orderPage },
  found_not_told: { title: 'Found during the work', todo: 'Call the customer, then write down what you said', href: orderPage },
  stain_without_answer: { title: 'Question about a stain', todo: 'Call the customer for a yes or no', href: orderPage },
  counts_differ: { title: 'Count mismatch', todo: 'Ask the customer and both people who counted', href: orderPage },
  nobody_home: { title: 'Nobody was home', todo: 'Agree on a new time', href: orderPage },
  not_paid: { title: 'Parcel came back, not paid', todo: 'Agree on the payment and a new time', href: orderPage },
  delivered_not_paid: { title: 'Brought back, not paid', todo: 'Call the customer', href: orderPage },
  asks_pay_later: { title: 'Asks to pay later', todo: 'The owner answers', href: orderPage },
  customer_to_call: { title: 'Customer to call', todo: 'No message has reached this customer', href: () => '/admin/messages' },
  message_not_sent: { title: 'Message not sent', todo: 'Tell the customer by phone', href: () => '/admin/messages' },
  compensation_to_pay: { title: 'Decided, not paid yet', todo: 'The accounts admin pays it', href: orderPage, oneDoesIt: true },
  money_to_give_back: { title: 'Money to give back', todo: 'The accounts admin pays it', href: orderPage, oneDoesIt: true },
  cash_difference: { title: 'Evening cash does not match', todo: 'The accounts admin writes down why', href: () => '/admin/cash' },
  with_who_left: { title: 'Clothes with somebody who left', todo: 'Get them back to the shop today', href: orderPage },
  cash_to_check: { title: 'Unmatched payment', todo: 'The accounts admin looks at it', href: orderPage },
  cut_to_decide: { title: 'Cut from a pay', todo: 'The owner decides', href: () => '/admin/problems' },
  stop_was_moved: { title: 'Entry for a reassigned visit', todo: 'Open the “Phones” page', href: () => '/admin/phones' },
  not_possible: { title: 'Offline entry to review', todo: 'Open the “Phones” page', href: () => '/admin/phones' },
  total_differs: { title: 'Phone showed another total', todo: 'Open the “Phones” page', href: () => '/admin/phones' }
}

/** The owner does not wait for a proposal, and says yes or no on a page of its own. */
export const forWhoDecides: typeof problemKinds = {
  claim: { ...problemKinds.claim, todo: 'You can decide now', who: (one) => (one.isCustomer || !one.person ? 'You decide' : `You decide. ${one.person} has proposed`) },
  asks_pay_later: { ...problemKinds.asks_pay_later, todo: 'You say yes or no', href: () => '/decisions' }
}

/** "2 years, 3 months" */
export function ageText(months: number) {
  const years = Math.floor(months / 12)
  const rest = months % 12
  return [years ? `${years} ${years === 1 ? 'year' : 'years'}` : '', rest || !years ? `${rest} ${rest === 1 ? 'month' : 'months'}` : ''].filter(Boolean).join(', ')
}
