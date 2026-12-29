import type { Right, RoleName, RolesResponse, UserSummary, WorkArea } from '@/types'

/** The work that the owner can tick, as people say it. The list itself and its order come from the backend: com.ironman.config.WorkList. */
export const areaNames: Record<WorkArea, string> = {
  delivery: 'Pickup and return',
  shop: 'Shop work',
  orders: 'Orders and visits',
  customers: 'Customers',
  offers: 'Offers and news',
  money: 'Money',
  team: 'Staff and history'
}

export const workWords: Partial<Record<Right, { name: string; says: string }>> = {
  DELIVER: { name: 'Pick up and deliver', says: 'Gets visits, counts at the door and takes the money there' },

  LEAD_SHOP: { name: 'Lead the shop', says: 'Takes the bags in, moves the orders on and gives work to the ironers' },
  WASH: { name: 'Wash', says: 'Sees the washing and marks it as done' },
  CONDITION: { name: 'Check stains and condition', says: 'Notes how a piece looks, and asks the customer if it is risky' },
  IRON: { name: 'Iron', says: 'Gets clothes to iron and sees the own count' },
  PACK: { name: 'Final check and packing', says: 'Checks the ironed pieces, packs them and gives the parcels out' },
  LIMITS: { name: 'Set the limits of a day', says: 'Pieces for each day, days for each service, and closed days' },
  SEE_PLACES: { name: 'See where every piece is', says: 'All pieces, and who has them now' },
  SEE_IRONING: { name: 'See the ironing count', says: 'What every ironer has done. No money' },

  SEE_ALL_ORDERS: { name: 'See all orders', says: 'Every order with its steps. Changes nothing' },
  PROBLEMS: { name: 'See the problems', says: 'Everything that goes wrong today, on one page' },
  PLAN_WORK: { name: 'Plan the visits', says: 'Gives the visits to the delivery men and sees where they are' },
  CHANGE_ORDER: { name: 'Move and cancel orders', says: 'For a customer who calls, also reports and answers' },
  AREAS: { name: 'Areas and times', says: 'Where the shop goes to, at which times, and who goes there' },

  CUSTOMERS: { name: 'See the customers', says: 'Names, numbers, addresses and messages' },
  BOOK_FOR_CALLER: { name: 'Book by phone', says: 'Opens an account and books for somebody who calls' },
  CLAIMS: { name: 'Answer customer reports', says: 'Something is damaged, missing or wrong' },
  CREDITS: { name: 'Give credits', says: 'Money off the next order, up to the limit' },
  ALL_CREDITS: { name: 'Give credits without a limit', says: 'Also takes back what somebody else has given' },
  PAY_LATER: { name: 'Allow to pay later', says: 'The customer gets the parcel before paying' },
  DECIDE: { name: 'Decide about damage and pay cuts', says: 'What the shop pays for a piece, and what is cut from a pay' },

  NEWS: { name: 'Write news', says: 'Messages to everybody, and what the landing page shows' },
  SHOP_FACE: { name: 'Change the name, the look and the texts', says: 'Logo and colours, the texts of the website, policies, messages to customers and lists' },
  COUPONS: { name: 'Make coupons', says: 'Codes that make an order cheaper' },
  PRICES: { name: 'Change the prices', says: 'Clothing types, prices and the delivery charge' },
  SHOP_NUMBERS: { name: 'Change the shop’s numbers', says: 'Phone and bKash number, free delivery and the limits for money' },

  SEE_MONEY: { name: 'See the money', says: 'What came in, what went out, and where it is' },
  REPORTS: { name: 'See the reports', says: 'How many orders, and how the shop is doing' },
  CHECK_PAYMENTS: { name: 'Check payments', says: 'Looks up bKash numbers and corrects a payment' },
  CASH: { name: 'Count the cash', says: 'Counts the envelopes, gives change and closes the day' },
  EXPENSES: { name: 'Write down expenses and wages', says: 'Everything that is paid out' },
  REFUNDS: { name: 'Pay money back', says: 'Refunds to customers' },
  SEE_PAY: { name: 'See the wages', says: 'What everybody has earned and got' },
  IRONING_RATES: { name: 'Change the pay for ironing', says: 'What an ironer gets for each piece' },
  FORGIVE_SHORTAGE: { name: 'Take missing cash off a name', says: 'The shop bears the loss' },

  STAFF_ACCOUNTS: { name: 'Manage staff accounts', says: 'Makes accounts and gives out roles of the shop and the delivery. No admins' },
  SEE_WAYS: { name: 'See where the delivery men were', says: 'Their way through the working day, and how long they stood somewhere' },
  HISTORY: { name: 'See the change history', says: 'Who changed what, when and why' },
  ACCOUNT_HISTORY: { name: 'See the history of accounts', says: 'Also changes of roles, and who signed in where' }
}

/** Two kinds of work that are safer with two people. The owner decides, the page only says it. None of these is in a role as it comes with the system. */
const risky: { one: Right[]; other: Right; says: string }[] = [
  { one: ['DELIVER'], other: 'CASH', says: 'Brings the cash of the customers and counts it too. Nobody else sees if some is missing.' },
  { one: ['DELIVER'], other: 'CHECK_PAYMENTS', says: 'Writes down bKash payments at the door and checks them too. A wrong number stays unseen.' },
  { one: ['DELIVER'], other: 'LEAD_SHOP', says: 'Brings the bags and takes them in too. If one gets lost, no second person has seen it.' },
  { one: ['DELIVER'], other: 'PACK', says: 'Gives the parcels out and takes them along too. If one gets lost, no second person has seen it.' },
  { one: ['IRON'], other: 'PACK', says: 'Irons, and does the final check on the own work. That also decides the own pay.' },
  { one: ['IRON'], other: 'IRONING_RATES', says: 'Irons, and sets the pay for each piece.' },
  { one: ['CLAIMS', 'CHANGE_ORDER'], other: 'REFUNDS', says: 'Cancels orders or answers reports, and pays the money back too.' },
  { one: ['STAFF_ACCOUNTS'], other: 'EXPENSES', says: 'Makes the accounts of the staff and writes down their wages too.' }
]

export const risksOf = (work: Right[]) => risky.filter(({ one, other }) => work.includes(other) && one.some((right) => work.includes(right))).map(({ says }) => says)

type Work = RolesResponse['work']

/** What is ticked, and what comes along with it. In the order of the page. */
export function withWhatItBrings(ticked: Right[], work: Work) {
  const all = new Set(ticked)
  for (const one of work) if (ticked.includes(one.right)) one.brings.forEach((right) => all.add(right))
  return work.map(({ right }) => right).filter((right) => all.has(right))
}

/** Which ticked work brings this one along. While that is ticked, this one cannot be taken away. */
export const broughtBy = (right: Right, ticked: Right[], work: Work) => work.filter((one) => ticked.includes(one.right) && one.brings.includes(right)).map((one) => one.right)

/** Only the owner gives it, with the own password. */
export const isOfficeWork = (ticked: Right[], work: Work) => work.some((one) => one.onlyByOwner && ticked.includes(one.right))

/** Without these an order does not get from one door to the other. */
const neededWork: Right[] = ['DELIVER', 'LEAD_SHOP', 'WASH', 'IRON', 'PACK']

/** Work that nobody has now. The owner can do nearly all of it anyway, and has to know that it waits. */
export function workOfNobody(staff: UserSummary[]) {
  return neededWork.filter((right) => {
    // Who leads the shop moves the washing on, also for a washer without a screen
    const does = (person: UserSummary) => person.work?.includes(right) || (right === 'WASH' && person.work?.includes('LEAD_SHOP'))
    return !staff.some((person) => person.active && does(person))
  })
}

/** For somebody whose roles are not known, for example from a phone that was offline since the last version. */
export const rolesOf = (person: Pick<UserSummary, 'role' | 'roles'>): RoleName[] => (person.roles?.length ? person.roles : [{ key: person.role, name: null }])
