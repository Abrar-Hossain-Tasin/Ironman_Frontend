// Auto-aligned with backend DTOs in com.ironman.dto.*.
// When the backend evolves, mirror the change here in the same PR.

import type { WorkIconName } from '@/types/shop'

import type { IssueResponse } from '@/types/claims'
import type { CreditResponse, WagePaid } from '@/types/money'
import type { SameDayPrice } from '@/lib/price-rule'

export type UserRole =
  | 'customer'
  | 'delivery_man'
  | 'shift_lead'
  | 'stain_expert'
  | 'ironer'
  | 'packer'
  | 'washer'
  | 'operations_admin'
  | 'accounts_admin'
  | 'owner'
  /** Works here with roles that the owner made. */
  | 'staff'

/** What a person may do. The backend decides it and checks every request again: com.ironman.config.Right. */
export type Right =
  | 'OWN_ACCOUNT'
  | 'OWN_PAY'
  | 'BOOK'
  | 'ASK_PRICE'
  | 'SEE_ORDER'
  | 'SEE_PARCEL'
  | 'SEE_ADDRESS'
  | 'CHANGE_ORDER'
  | 'FOLLOW_DELIVERY'
  | 'DELIVER'
  | 'SHOP_WORK'
  | 'WASH'
  | 'LEAD_SHOP'
  | 'IRON'
  | 'PACK'
  | 'SEE_ALL_ORDERS'
  | 'PLAN_WORK'
  | 'CUSTOMERS'
  | 'CLAIMS'
  | 'STAFF_ACCOUNTS'
  | 'ADMIN_ACCOUNTS'
  | 'ACCOUNT_HISTORY'
  | 'PRICES'
  | 'SHOP_NUMBERS'
  | 'CHECK_PAYMENTS'
  | 'REFUNDS'
  | 'CREDITS'
  | 'ALL_CREDITS'
  | 'CASH'
  | 'FORGIVE_SHORTAGE'
  | 'EXPENSES'
  | 'SEE_MONEY'
  | 'PAY_LATER'
  | 'COUPONS'
  | 'REPORTS'
  | 'NEWS'
  | 'SHOP_FACE'
  | 'ANSWER_QUESTION'
  | 'SEE_PHOTO'
  | 'CONDITION'
  | 'FINISH_PIECE'
  | 'LIMITS'
  | 'AREAS'
  | 'SEE_PLACES'
  | 'SEE_IRONING'
  | 'SEE_PAY'
  | 'IRONING_RATES'
  | 'REPORT'
  | 'PROBLEMS'
  | 'DECIDE'
  | 'ASK_PAY_LATER'
  | 'BOOK_FOR_CALLER'
  | 'HISTORY'
  | 'SEE_WAYS'
  | 'DELETE_ACCOUNT'

/** Section 2 of docs/REQUIREMENTS.md. While the clothes are in the shop, it is the step of the slowest part. */
export type OrderStatus =
  | 'booked'
  | 'pickup_planned'
  | 'on_the_way_to_pickup'
  | 'picked_up'
  | 'in_shop'
  | 'sorted'
  | 'cleaning'
  | 'ironing'
  | 'final_check'
  | 'ready'
  | 'delivery_planned'
  | 'out_for_delivery'
  | 'delivered'
  | 'closed'
  | 'cancelled'

/** Washing and ironing, and dry cleaning, move through the shop on their own. */
export type PartKind = 'laundry' | 'dry_cleaning'
export type PartStep = 'waiting' | 'sorted' | 'cleaning' | 'ironing' | 'final_check' | 'ready'

/** A visit to the customer's door. */
export type StopKind = 'pickup' | 'delivery'
export type StopState = 'open' | 'planned' | 'on_the_way' | 'arrived' | 'done' | 'nobody_home' | 'not_paid' | 'cancelled'

/** How the customer said yes to a count. */
export type AgreedHow = 'phone' | 'slip' | 'call'

/** How the clothes come back. */
export type Finish = 'fold' | 'hanger'
/** How the customer wants to pay. What was really paid stands in the payments. */
export type PaymentMethod = 'cod' | 'bkash'
export type PaidWith = 'cash' | 'bkash'

/** What was paid for an order, and what is still due. */
export type Money = {
  /** With the bKash numbers that nobody has looked up yet. */
  paid: number
  notChecked: number
  refunded: number
  /** Less than zero: the customer gets something back. */
  due: number
  /** Without missing pieces. */
  dueNow: number
}

export type PaymentResponse = {
  id: string
  orderId: string
  orderNumber: string
  customer: string
  method: PaidWith
  amount: number
  state: 'received' | 'to_check' | 'not_found' | 'struck_out'
  paidBy: string
  collectedBy: string
  transactionId: string | null
  payerPhone: string | null
  collectedAt: string
  checkedBy: string | null
  checkedAt: string | null
  /** Who has the cash now, or where it is. Only for cash. */
  cashIsWith: string | null
  note: string | null
  /** Only for the office. */
  struckBy: string | null
  struckAt: string | null
}

export type PaymentsResponse = {
  /** All of them, whatever the days are. */
  toCheck: PaymentResponse[]
  /** Numbers of `toCheck` that were not found once before. */
  refused: { transactionId: string; orderNumber: string; by: string; at: string }[]
  payments: PaymentResponse[]
  cash: number
  bkash: number
}

export type DiscountType = 'percent' | 'fixed'
export type IssueType = 'damage' | 'missing' | 'wrong_item' | 'late' | 'other'
export type IssueStatus = 'open' | 'in_review' | 'resolved' | 'rejected'

// ── Auth ─────────────────────────────────────────────────────────────────
export type UserSummary = {
  id: string
  fullName: string
  email: string | null
  phone: string | null
  role: UserRole
  profilePictureUrl?: string | null
  active: boolean
  emailVerified?: boolean
  phoneVerified?: boolean
  language?: 'bn' | 'en'
  /** The office typed it, and this person has not chosen an own one yet. */
  passwordFromOffice?: boolean
  /** Only in the answer about oneself. */
  rights?: Right[]
  /** Only of somebody who works here, about oneself and in the list of the staff. */
  roles?: RoleName[]
  /** What the roles and the extra work say together. An owner may do everything, and does only this. */
  work?: Right[]
  /** Only in the list of the staff: work beside the roles, and whether only an owner changes this account. */
  extraRights?: Right[]
  onlyByOwner?: boolean
}

/** The key is "ironer", or the id of a role that the owner made. Only that one has a name. */
export type RoleName = { key: string; name: string | null }

export type WorkArea = 'delivery' | 'shop' | 'orders' | 'customers' | 'offers' | 'money' | 'team'

export type WorkRole = RoleName & {
  id: string
  work: Right[]
  /** As the system brings it. Null: the owner made this role. */
  standard: Right[] | null
  onlyByOwner: boolean
  active: boolean
  people: string[]
}

export type RolesResponse = {
  /** Everything that can be ticked, in the order of the page. */
  work: { right: Right; area: WorkArea; onlyByOwner: boolean; brings: Right[] }[]
  roles: WorkRole[]
}

export type CodeSentResponse = {
  message: string
  /** The code itself, only on a computer for testing. */
  testCode?: string
}

export type SessionResponse = {
  id: string
  device: string | null
  startedAt: string
  lastUsedAt: string
  thisOne: boolean
}

/** Of a staff account, the newest first. */
export type AccountHistoryResponse = {
  signIns: {
    device: string | null
    startedAt: string
    lastUsedAt: string
    endedAt: string | null
    endReason: 'signed_out' | 'password_changed' | 'switched_off' | 'replaced' | null
  }[]
  changes: {
    changedAt: string
    changedBy: string
    what: string
    oldValue: string | null
    newValue: string | null
    reason: string
  }[]
}

export type AuthResponse = {
  tokenType?: 'Cookie'
  user: UserSummary
  csrfToken?: string | null
  /** Only in the app: the short token, how many minutes it is good for, and the long one that renews it. */
  accessToken?: string | null
  refreshToken?: string | null
  minutes?: number | null
}

// ── Addresses & catalog ──────────────────────────────────────────────────
export type AddressResponse = {
  id: string
  label: string
  addressLine1: string
  addressLine2?: string | null
  areaId: string
  /** The name of the area. */
  area: string
  city: string
  postalCode?: string | null
  latitude?: number | null
  longitude?: number | null
  contactWay: ContactWay
  /** Who else may hand over and receive. */
  people: string[]
  defaultAddress: boolean
}

/** How the delivery man tells that he is at the door. */
export type ContactWay = 'message' | 'call' | 'no_bell'

/** A part of the town that the shop comes to. */
export type AreaResponse = {
  id: string
  name: string
  nameBn: string
}

export type ServiceCategory = {
  id: string
  code: string
  name: string
  nameBn: string
  description?: string | null
  descriptionBn?: string | null
  icon?: WorkIconName
  part: PartKind
  needsCleaning?: boolean
  needsIroning: boolean
  /** So many days lie between pickup and return at least. */
  serviceDays: number
  /** So many hours after the pickup it can come back on the same day. Null: never. */
  sameDayHours: number | null
  iconUrl?: string | null
  startingPrice?: number
  displayOrder?: number
}

export type ClothingType = {
  id: string
  name: string
  nameBn: string
  iconUrl?: string | null
  displayOrder?: number
}

export type PricingCell = {
  id: string
  serviceCategoryId: string
  serviceCategoryName: string
  clothingTypeId: string
  clothingTypeName: string
  price: number
  currency: string
  effectiveFrom: string
}

/** A price of today or of the past. */
export type PriceHistoryResponse = {
  id: string
  serviceCategoryName: string
  clothingTypeName: string
  price: number
  effectiveFrom: string
  /** Null: this is the price of today. */
  effectiveTo: string | null
  /** Null: from the first price list. */
  setBy: string | null
  reason: string
}

/** What the delivery costs, and how to reach and to pay the shop. */
export type ShopNumbersResponse = {
  /** 0, while pickup and return are free. */
  deliveryCharge: number
  freeDeliveryFrom: number
  extraTripCharge: number
  /** What it costs on top to get the clothes back on the day of the pickup. Null: not offered. */
  sameDay: SameDayPrice | null
  /** A lost piece is paid with at most so many times its price. */
  lossFactor: number
  bkashNumber: string | null
  bkashKind: BkashKind | null
  shopPhone: string | null
  shopEmail: string | null
  /** So long after the return something can be reported on the page of the order. */
  claimHours: number
  /** So long the customer waits for our written answer to a report. */
  answerHours: number
  /** So long we look for a missing piece before it counts as lost. */
  searchHours: number
  doorWaitMinutes: number
  /** Working days until a refund is paid. */
  refundDays: number
  /** Whether the page of an order has a map while the delivery man comes to the door. */
  customersSeeDeliveryMan: boolean
  /** The address of the website. The app needs it for "Open the website" on the page "Landing page". */
  website: string | null
}

/** What the customer has to choose in the bKash app: a personal number, or one of a merchant. */
export type BkashKind = 'send_money' | 'payment'

/** One change of what the shop decides about itself. about: a day, or the name of what was changed. */
export type ChangeResponse = { at: string; by: string; subject: string; about: string | null; what: string; oldValue: string | null; newValue: string | null; reason: string }

/** An entry of the history. about: the name of what was changed, if it is not an order. */
export type HistoryEntry = Omit<ChangeResponse, 'by' | 'reason'> & { by: string | null; orderId: string | null; orderNumber: string | null; reason: string | null }

export type HistoryResponse = { entries: HistoryEntry[]; page: number; size: number; total: number }

/** What the shop can finish. weeklyDayOff: 0 is Sunday, null means open every day. */
export type LimitsResponse = {
  /** sameDay: so many of the pieces come back on the day of their pickup. */
  days: { day: string; open: boolean; note: string | null; limit: number; pieces: number; sameDay: number; visits: number }[]
  /** sameDayHours: null means never. */
  services: { id: string; name: string; days: number; sameDayHours: number | null }[]
  usualLimit: number
  weeklyDayOff: number | null
  /** Whether customers can book it at the moment. The accounts admin and the owner switch it. */
  sameDayOn: boolean
  /** So many pieces can come back on the day of their pickup, every day. */
  sameDayPieces: number
  changes: ChangeResponse[]
}

export type ClothTypeResponse = { id: string; name: string; nameBn: string; alwaysPhoto: boolean; offered: boolean; displayOrder: number }

export type AreasResponse = {
  areas: { id: string; name: string; nameBn: string; usualManId: string | null; usualMan: string | null; served: boolean; displayOrder: number }[]
  windows: { id: number; startsAt: string; endsAt: string; visits: number; offered: boolean }[]
  men: { id: string; name: string }[]
  changes: ChangeResponse[]
}

export type NumbersResponse = {
  /** False: pickup and return are free, and the charge is only kept. */
  deliveryChargeOn: boolean
  deliveryCharge: number
  freeDeliveryFrom: number
  extraTripCharge: number
  sameDayOn: boolean
  sameDayType: DiscountType
  sameDayValue: number
  changeAmount: number
  creditLimit: number
  creditDays: number
  lossFactor: number
  claimHours: number
  answerHours: number
  searchHours: number
  doorWaitMinutes: number
  refundDays: number
  bkashNumber: string | null
  bkashKind: BkashKind | null
  shopPhone: string | null
  shopEmail: string | null
  payCutsAllowed: boolean
  /** How somebody without the app gets the copy of an order that was booked in a call. */
  phoneOrderCopy: PhoneOrderCopy
  changes: ChangeResponse[]
}

export type PhoneOrderCopy = 'sms' | 'email' | 'none'

/** A day of the shop and the room that is left. */
export type DayResponse = {
  day: string
  open: boolean
  /** Why it is closed. */
  note: string | null
  /** So many pieces can still be promised for this return day. */
  piecesLeft: number
  /** So many of them can be collected on this day too. 0, while the shop does not offer it. */
  sameDayLeft: number
  /** Empty on a closed day. Today only the ones that have not begun. */
  windows: { id: number; startsAt: string; endsAt: string; left: number }[]
}

// ── Landing page ─────────────────────────────────────────────────────────
export type Drawing = 'iron' | 'van' | 'machine'

/** What the top of the landing page says. Where the English is missing, the Bangla is shown. */
export type HeroSlide = {
  id: string
  title: string | null
  /** Null: the picture says everything. */
  titleBn: string | null
  /** The last words of the title, in red. */
  titleEnd: string | null
  titleEndBn: string | null
  text: string | null
  textBn: string | null
  /** Shown if there is no picture. */
  drawing: Drawing
  pictureId: string | null
  /** A design of the shop with words in it. Nothing of it is cut off. */
  wholePicture: boolean
}

export type NewsKind = 'notice' | 'promotion' | 'sale'

/** A notice, a promotion or a sale that runs now. */
export type Announcement = {
  id: string
  kind: NewsKind
  title: string | null
  /** Null: the picture says everything. */
  titleBn: string | null
  text: string | null
  textBn: string | null
  pictureId: string | null
  /** In points. Null: not known. */
  pictureWidth: number | null
  pictureHeight: number | null
  /** The picture is a design of the shop, and it is the announcement. */
  wholePicture: boolean
  couponCode: string | null
  /** This day too. Null: until the office switches it off. */
  lastDay: string | null
  /** By itself, as soon as somebody comes in. */
  opens: boolean
  /** Its picture stands on the landing page too. */
  onPage: boolean
  changedAt: string
}

/** Only one slide, if the top of the page stands still. None, if the page is shown without its top. */
export type LandingResponse = { heroShown: boolean; slides: HeroSlide[]; announcements: Announcement[] }

/** Null: as it was at the beginning. */
type ChangedBy = { changedBy: string | null; changedAt: string }

export type OfficeSlide = HeroSlide & ChangedBy & { active: boolean }

export type OfficeAnnouncement = Omit<Announcement, 'couponCode' | 'pictureWidth' | 'pictureHeight'> & ChangedBy & {
  couponId: string | null
  firstDay: string
  active: boolean
  state: 'running' | 'coming' | 'off' | 'over'
}

/** What the office sees and changes. The coupons are the ones that every customer can use. */
export type OfficeLanding = {
  heroShown: boolean
  heroMoves: boolean
  slides: OfficeSlide[]
  announcements: OfficeAnnouncement[]
  coupons: { id: string; code: string; description: string | null }[]
}

// ── Tracking & live location ─────────────────────────────────────────────
/** What somebody without a sign-in sees of an order. */
export type PublicTrackingEvent = {
  /** Null: the whole order. */
  part: PartKind | null
  status: OrderStatus | PartStep | 'nobody_home' | 'not_paid' | 'missing' | 'found'
  timestamp: string
}

export type TrackingEvent = PublicTrackingEvent & {
  id: string
  orderId: string
  orderNumber: string
  /** A reason or a remark, if there is one. */
  description: string | null
  /** Null: the system, or somebody whose name is not for this reader. */
  updatedBy: string | null
  actorRole: UserRole | null
}

export type DeliveryLocation = {
  deliveryManId: string
  deliveryManName: string
  latitude: number
  longitude: number
  accuracy?: number | null
  orderId?: string | null
  orderNumber?: string | null
  updatedAt: string
}

export type WayRule = { customersSee: boolean; following: boolean; from: string; until: string; standingMinutes: number }

/** One working day of all delivery men. */
export type WaysResponse = {
  rule: WayRule
  day: string
  /** Older ones are deleted. */
  firstDay: string
  men: { id: string; name: string; /** Null: nothing came on this day. */ lastSeenAt: string | null; /** Stood somewhere without a visit there. */ idleMinutes: number; /** Nobody knows where he was. */ gapMinutes: number }[]
  changes: ChangeResponse[]
}

export type WayPoint = { latitude: number; longitude: number; at: string }

export type WayStay = { latitude: number; longitude: number; from: string; until: string; minutes: number; /** Null: none of his visits was there. */ visit: { orderId: string; orderNumber: string; kind: StopKind; area: string } | null }

export type WayGap = { from: string; until: string; minutes: number; reason: 'switched_off' | 'not_allowed' | 'fake' | 'silent' }

export type WayResponse = { deliveryManId: string; deliveryManName: string; points: WayPoint[]; stays: WayStay[]; gaps: WayGap[] }

// ── Orders ───────────────────────────────────────────────────────────────
export type OrderItemResponse = {
  id: string
  lineNumber: number
  part: PartKind
  clothingTypeId: string
  clothingTypeName: string
  serviceCategoryId: string
  serviceCategoryName: string
  quantity: number
  unitPrice: number
  subtotal: number
  finish: Finish
  notes: string | null
  /** So many pieces cost less than the price, or nothing. Null before the pickup. */
  lessPieces?: number | null
  /** Why, if it is the same for all of them. */
  lessReason?: string | null
  /** At the door. Null before the pickup. */
  counted: number | null
  /** When the bag was opened. Null before that. */
  inShop: number | null
  /** What there really is now, also what was found in the bag. Null before the pickup. */
  pieces: number | null
}

/** One visit to the door. */
export type StopResponse = {
  id: string
  kind: StopKind
  tripNumber: number
  day: string
  windowId: number
  startsAt: string
  endsAt: string
  state: StopState
  deliveryManId: string | null
  deliveryMan: string | null
  /** Only on the page of an order, for the office. */
  deliveryManPhone: string | null
  charge: number
  /** Null for those who may not see addresses. */
  place: {
    contactName: string
    contactPhone: string
    addressLine1: string
    addressLine2: string | null
    areaId: string
    area: string
    city: string
    postalCode: string | null
    latitude: number | null
    longitude: number | null
    contactWay: ContactWay
    people: string[]
    /** Where the delivery man was when he finished. Null, if his phone did not tell it. */
    stoodAtLatitude: number | null
    stoodAtLongitude: number | null
  } | null
  onTheWayAt: string | null
  arrivedAt: string | null
  firstCallAt: string | null
  secondCallAt: string | null
  finishedAt: string | null
  /** We came outside the promised time, so the next trip is free. */
  shopAtFault: boolean
  receivedByName: string | null
}

export type OrderResponse = {
  id: string
  orderNumber: string
  customer: UserSummary
  status: OrderStatus
  parts: { id: string; kind: PartKind; step: PartStep; since: string }[]
  /** The newest visit of its kind. */
  pickup: StopResponse
  delivery: StopResponse
  /** The ones before that did not work out, and the newest one if it did not either. */
  missedVisits: StopResponse[]
  /** What both sides agreed on at the door. Null before the pickup. */
  count: { countedBy: string; agreedName: string; agreedHow: AgreedHow; slipNumber: string | null; at: string } | null
  /** When the bag was opened. */
  shopCount: { countedBy: string; at: string } | null
  /** More than at the door. The office asks the customer. */
  waitingPieces: number
  /** Nobody finds them. The person who had them last is only for the office. */
  missingPieces: { clothing: string; service: string; since: string; until: string; lastPlace: string; lastPerson: string | null }[]
  /** Photos, stains and questions, only of the pieces that have any. */
  pieceNotes: PieceNote[]
  /** The finished pieces can come first. */
  canComeInTwo: boolean
  /** The pieces that followed are packed, and nobody has chosen yet when they come. */
  restNeedsTime: boolean
  promisedDay: string
  serviceDays: number
  specialInstructions: string | null
  bagNumber: string | null
  bagCount: number | null
  /** Booked, and from the count at the door on what there really is. */
  pieces: number
  paymentMethod: PaymentMethod
  servicesTotal: number
  deliveryCharge: number
  extraTripCharge: number
  discountAmount: number
  couponCode: string | null
  creditAmount: number
  totalAmount: number
  money: Money
  /** Why the owner lets the customer pay later. Only for the office. */
  payLater: string | null
  /** Somebody asked the owner. Null as long as nobody did, and for customers. answer: null is not answered yet. */
  payLaterAsked: { question: string; by: string; at: string; answer: boolean | null } | null
  /** The customer cancels after the pickup. The costs are null until the shop has counted what is finished. */
  stopped: {
    reason: string
    by: string
    at: string
    countedAt: string | null
    countedBy: string | null
    finished: number
    washed: number
    untouched: number
    services: number | null
    delivery: number | null
    sameDay: number | null
    total: number | null
    agreedAt: string | null
  } | null
  /** Until then the customer can report something. Null before the clothes are back. */
  reportUntil: string | null
  /** Who has the parcel, while it is out. */
  parcelWith: string | null
  /** Who has the clothes and does not work here any more. Only for the office. */
  withWhoLeft: string | null
  items: OrderItemResponse[]
  /** Booked to come back on the day of the pickup. Null: a normal order. */
  sameDay: OrderSameDay | null
  /** Decided by the backend, so that no page offers what it would refuse. */
  canMovePickup: boolean
  canMoveDelivery: boolean
  canCancel: boolean
  /** What one more trip costs after the missed ones. */
  nextPickupCost: number
  nextDeliveryCost: number
  cancelReason: string | null
  createdAt: string
  updatedAt: string
}

/**
 * hours: so long after the pickup the work is done. result: null while the promise is open, 'stays' when it was kept or the
 * customer wanted a later day, 'off' when the shop was too late.
 */
export type OrderSameDay = { charge: number; hours: number | null; result: 'stays' | 'off' | null }

export type OrderSearchResponse = {
  content: OrderResponse[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export type OrderNoteResponse = { body: string; writtenBy: string; createdAt: string; orderId: string; orderNumber: string }

export type QuoteResponse = {
  lines: {
    clothingTypeId: string
    clothingTypeName: string
    serviceCategoryId: string
    serviceCategoryName: string
    quantity: number
    unitPrice: number
    subtotal: number
  }[]
  servicesTotal: number
  deliveryCharge: number
  freeDeliveryFrom: number
  sameDayCharge: number
  discountAmount: number
  couponCode: string | null
  /** What the credits take off. */
  creditAmount: number
  /** A credit is good for one order, so this rest of it would be gone. */
  creditLost: number
  /** Everything the customer can use today. */
  credits: CreditResponse[]
  total: number
  serviceDays: number
  /** Null, if no pickup day was sent. */
  earliestReturnDay: string | null
  /** What the shop offers for the day of the pickup. hours: null, because some of the work never can. Null: nothing at the moment. */
  sameDay: { hours: number | null; charge: number; never: string[] } | null
}

// ── Planning ─────────────────────────────────────────────────────────────
export type PlanRow = {
  stop: StopResponse
  orderId: string
  orderNumber: string
  orderStatus: OrderStatus
  customer: string
  pieces: number
  bagNumber: string | null
  total: number
  /** The clothes shall come back on the day of the pickup. */
  sameDay: boolean
}

/** The visits of a day, for the office. */
export type PlanResponse = {
  day: string
  stops: PlanRow[]
  /** Visits of days that are over, and nobody has finished them. */
  leftOver: PlanRow[]
  /** lastHeardFrom: when his app asked for something the last time. Without internet he does not know about changes. */
  deliveryMen: { id: string; name: string; lastHeardFrom: string | null }[]
}

/** Visits of a day that nobody has. */
export type OpenDay = { day: string; visits: number }

/** What the office can still change about the count, with the customer's yes in a call. */
export type CountChange = {
  /** Null: it can be changed. */
  whyNot: string | null
  /** The bag is closed, so clothes of another kind can still turn up. */
  canAdd: boolean
  lines: { itemId: string; clothing: string; service: string; notes: string | null; now: number; least: number; canGrow: boolean; unitPrice: number }[]
}

/** Something that was done on a phone without internet, and did not fit when it came. */
export type LateTap = {
  id: string
  deliveryMan: string
  phone: string | null
  action: 'on_my_way' | 'arrived' | 'nobody_home' | 'door_count' | 'handover' | 'not_paid'
  orderId: string | null
  orderNumber: string | null
  visit: StopKind | null
  doneAt: string
  receivedAt: string
  /** The step counts, only the amounts differ. */
  wasDone: boolean
  why: 'stop_was_moved' | 'not_possible' | 'total_differs'
  reason: string | null
  typed: {
    lines?: { quantity: number }[]
    more?: { quantity: number }[]
    bagNumber?: string
    total?: number
    cash?: number
    bkash?: number
    transactionId?: string
    agreedName?: string
    receivedBy?: string
  }
}

export type PhonesResponse = {
  phones: { personId: string; name: string; phone: string | null; lastHeardFrom: string | null; appVersion: string | null; device: string | null; openVisits: number; toCheck: number }[]
  toCheck: LateTap[]
}

// ── At the door ──────────────────────────────────────────────────────────
/** Everything that a delivery man needs at one door. */
export type DoorStop = {
  stop: StopResponse
  orderId: string
  orderNumber: string
  orderStatus: OrderStatus
  bagNumber: string | null
  pieces: number
  /** False: the parcel is still in the shop. */
  canBegin: boolean
  /** So long he waits if nobody opens. */
  waitMinutes?: number
  /** What he took in cash with this parcel. */
  cash?: number | null
  lines: { itemId: string; clothing: string; service: string; quantity: number; counted: number | null; unitPrice: number; finish: Finish; notes: string | null }[]
  specialInstructions: string | null
  /** What the office promised. */
  notes: string[]
  paymentMethod: PaymentMethod
  total: number
  /** For the new total while he counts. */
  numbers: {
    deliveryCharge: number
    freeDeliveryFrom: number
    /** Only for an order that comes back on the day of its pickup. */
    sameDay: SameDayPrice | null
    extraTrips: number
    credit: number
    services: number
    discount: number
    coupon: Pick<CouponResponse, 'discountType' | 'discountValue' | 'minOrderAmount' | 'maxDiscountAmount'> | null
  }
  paid: number
  /** What he takes at the door. */
  due: number
  /** The owner allows the customer to pay later. */
  payLater: boolean
  /** The question to the owner. Its answer is empty until it is there. */
  payLaterAsked?: { question: string; by: string; at: string; answer: boolean | null } | null
  /** The clothes shall come back on the day of the pickup. */
  sameDay: boolean
  /** Why the trip before did not work out. A copy on the phone from an older version does not have it. */
  missedBefore?: 'nobody_home' | 'not_paid' | null
  /** Why less was paid, if the phone could not know it at the door. */
  lessPaid?: string | null
}

export type MyDayResponse = {
  day: string
  stops: DoorStop[]
  /** Collected, and not yet given to the shop. */
  bags: { orderId: string; orderNumber: string; bagNumber: string; bagCount: number; pieces: number; /** The order knows nothing of it, the office looks at it. */ apart?: boolean }[]
  /** Parcels that nobody took. */
  back: { orderId: string; orderNumber: string; pieces: number }[]
}

// ── In the shop ──────────────────────────────────────────────────────────
/** A packed order, in the shop or with a delivery man. */
export type ParcelResponse = {
  orderId: string
  orderNumber: string
  out: boolean
  /** It did not work out at the door. The customer chooses again. */
  needsNewTime: boolean
  pieces: number
  day: string
  startsAt: string
  endsAt: string
  deliveryMan: string | null
  due: number
  payLater: boolean
  bagCount: number | null
  /** It was promised for the day of the pickup. */
  sameDay: boolean
  /** What belongs to the order and nobody finds. The parcel leaves without it. */
  missing: { tag: number | null; clothing: string }[]
}

/** A bag that is on its way to the shop. */
export type BagResponse = {
  orderId: string
  orderNumber: string
  bagNumber: string
  bagCount: number
  pieces: number
  promisedDay: string
  deliveryMan: string
  collectedAt: string
  /** It shall go back today, so it is opened first. */
  sameDay: boolean
}

/** An order as the shop floor sees it. No customer, no address and no price. */
export type ShopOrder = {
  orderId: string
  orderNumber: string
  status: OrderStatus
  bagNumber: string
  bagCount: number
  /** It has to be packed by then. */
  dueDay: string
  dueTime: string
  late: boolean
  /** It was collected today and shall go back today. */
  sameDay: boolean
  specialInstructions: string | null
  /** The customer cancels: count what is finished, wait for the yes, or pack everything as it is. */
  stopped: 'count' | 'wait' | 'pack' | null
  parts: ShopPart[]
}

export type ShopPart = {
  id: string
  kind: PartKind
  step: PartStep
  since: string
  /** Null at the end, and while somebody has to ask the customer. */
  next: PartStep | null
  before: PartStep | null
  waiting: boolean
  /** The washer has finished, and nobody irons it yet. */
  washedAt: string | null
  ironerId: string | null
  ironer: string | null
  lines: ShopLine[]
}

export type ShopLine = {
  itemId: string
  clothing: string
  service: string
  finish: Finish
  notes: string | null
  /** False: the washer leaves it alone, though it lies with the others. */
  cleaned: boolean
  /** The same for the ironer. */
  ironed: boolean
  /** Washed and ironed, so a cancelled order can stop in between. */
  canBeWashedOnly: boolean
  pieces: ShopPiece[]
}

export type ShopPiece = {
  id: string
  /** The number on the tag. Null before the bag is opened, and when it is packed. */
  tag: number | null
  mark: PieceMark | null
  extra: boolean
  /** Not in the count at the door. The office asks the customer about it. */
  tooMuch: boolean
  arrived: boolean
  packed: boolean
  /** It follows after the parcel. */
  later: boolean
  care: Care | null
  /** By their code in the list of the shop: markName() in lib/shop.ts. */
  marks: string[]
  notes: string[]
  /** The same with the name and the time, for who asks about it. */
  seen: { marks: string[]; care: Care | null; note: string | null; by: string; at: string }[]
  needsPhoto: boolean
  photos: PhotoResponse[]
  question: QuestionResponse | null
  /** Why the packer sent it back, until it is good. */
  sentBack: {
    reason: string
    by: string
    at: string
    /** Whether the ironing before counts for the pay all the same. Null: nobody had ironed it. */
    paid: boolean | null
  } | null
  /** Who ironed it, or shall do it. */
  ironerId: string | null
  ironer: string | null
  /** How far it was when the customer cancelled. */
  done: 'finished' | 'washed' | 'nothing' | null
  /** Written down in the last minutes. Whoever did it can still take it back. */
  fresh: { id: string; photo: boolean; marks: string[]; care: Care | null; note: string | null; by: string; until: string }[]
}

export type Care = 'low_heat' | 'no_iron' | 'normal'
/** The picture itself comes from /photos/{id}. The name is only for the shop and the office. */
export type PhotoResponse = { id: string; purpose: 'condition' | 'found' | 'claim'; takenAt: string; takenBy: string | null }
/** Without an answer until `dueAt` the piece is cleaned gently. */
export type QuestionResponse = { id: string; question: string; dueAt: string; answer: 'yes' | 'no' | 'no_answer' | null; answeredAt: string | null }

/** A piece that goes its own way. */
export type SinglePiece = {
  order: Pick<ShopOrder, 'orderId' | 'orderNumber' | 'status' | 'dueDay' | 'dueTime' | 'late'>
  itemId: string
  clothing: string
  service: string
  finish: Finish
  notes: string | null
  piece: ShopPiece
  chooseIroner: boolean
  /** Where it was when somebody missed it, and who had it. Only for a piece that nobody finds. */
  lastPlace: string | null
  lastPerson: string | null
}

/** A bag that came in, or a single piece that was finished or sent back, a moment ago. */
export type WrongTap = {
  /** Of the piece, or of the order for a bag. */
  id: string
  orderNumber: string
  bag: string | null
  tag: number | null
  clothing: string | null
  until: string
}

/** A part that was finished a moment ago. Until then a wrong tap can be taken back. */
export type JustDone = {
  /** Into the machine, and not finished. */
  started: boolean
  partId: string
  orderNumber: string
  /** Only if the order has two parts. */
  kind: PartKind | null
  /** Nobody knows the numbers by heart. */
  clothes: { clothing: string; pieces: number }[]
  since: string
  until: string
}

/** A piece of an order about which there is something to say. */
export type PieceNote = {
  id: string
  tag: number | null
  clothing: string
  service: string
  /** By their code in the list of the shop: markName() in lib/shop.ts. */
  marks: string[]
  notes: string[]
  /** Only for the office. */
  foundInWork: string[]
  /** What the office has told the customer about it. `customerTold` false: only the office sees it. */
  told: { customerTold: boolean; words: string; at: string; by: string | null }[]
  /** Only for the office: something was found, and nobody has called yet. */
  toTell: boolean
  care: Care | null
  photos: PhotoResponse[]
  question: QuestionResponse | null
  /** Why nothing was done with it. */
  refused: string | null
  later: boolean
}

/** An order that was looked for by its number. */
export type ShopHeading = { orderId: string; orderNumber: string; status: OrderStatus; dueDay: string; dueTime: string; late: boolean; goesBack: boolean; ironers: string[]; missing: number }

/** The answer to "Where is this order?". The places are empty before the pickup and after the return. */
export type FoundOrder = ShopHeading & { places: { place: string; person: string | null; pieces: number }[] }

export type TaggedPieceResponse = { order: ShopOrder; pieceId: string; place: string; person: string | null }

export type PlacesResponse = {
  total: number
  places: { place: string; personId: string | null; person: string | null; pieces: number; orders: { id: string; number: string; pieces: number; what: string }[] }[]
}

/** What one ironer has done. The amount is empty for people who may not see the pay. */
export type IroningCount = {
  ironerId: string
  ironer: string
  pieces: number
  sentBack: number
  amount: number | null
  /** So many have no rate yet. */
  withoutRate: number
  /** Ironed, and not checked yet. */
  atThePacker: number
  days: { day: string; pieces: number; sentBack: number; amount: number | null }[]
  /** One line for each cloth type and rate. Empty for people who may not see the pay. */
  lines: { clothing: string; pieces: number; rate: number | null; amount: number | null }[]
  /** The last wages, only in the own count. */
  paid: WagePaid[]
}

/** One line of the notebook. Struck: why it does not count any more. */
export type IroningCheck = {
  id: number
  at: string
  orderNumber: string
  tag: number | null
  clothing: string
  accepted: boolean
  reason: string | null
  atFault: boolean | null
  checkedBy: string
  amount: number | null
  struck: string | null
}

export type IroningRate = {
  clothingTypeId: string
  clothing: string
  rate: number | null
  since: string | null
  before: { rate: number; from: string; until: string | null; setBy: string; reason: string }[]
}

/** Only a piece that is not where its order is has a mark. */
export type PieceMark = 'waiting' | 'again_cleaning' | 'again_ironing' | 'refused' | 'missing' | 'lost' | 'not_handed_over' | 'typed_by_mistake'

export type Ironer = { id: string; name: string; pieces: number }
export type BoardResponse = { orders: ShopOrder[]; ironers: Ironer[] }

/** What the office asks the customer about, and the bill if they say yes. */
export type ExtraPiecesResponse = { lines: { clothing: string; service: string; quantity: number; unitPrice: number }[]; total: number }

// ── Coupons ──────────────────────────────────────────────────────────────
export type CouponResponse = {
  id: string
  code: string
  description?: string | null
  descriptionBn?: string | null
  discountType: DiscountType
  discountValue: number
  minOrderAmount?: number | null
  maxDiscountAmount?: number | null
  validFrom?: string | null
  validTo?: string | null
  maxUses?: number | null
  currentUses: number
  maxUsesPerUser: number
  active: boolean
}

// ── Issues & reviews ─────────────────────────────────────────────────────
export type ReviewResponse = {
  id: string
  orderId: string
  customerId: string
  customerName: string
  deliveryManId?: string | null
  overallRating: number
  serviceRating?: number | null
  deliveryRating?: number | null
  comment?: string | null
  createdAt: string
}

// ── Messages ─────────────────────────────────────────────────────────────
export type MessageWay = 'push' | 'sms' | 'email' | 'call'

/** One message to one person, as the office sees it. */
export type MessageResponse = {
  id: string
  createdAt: string
  person: string
  role: UserRole
  sendTo: string | null
  way: MessageWay
  kind: string
  orderId: string | null
  orderNumber: string | null
  title: string | null
  body: string
  state: 'waiting' | 'done' | 'failed' | 'dropped'
  /** A test sender took it, so nobody got it. */
  onlyTest: boolean
  /** Somebody in the office has to tell the person. */
  toDo: boolean
  attempts: number
  lastError: string | null
  doneAt: string | null
  toldBy: string | null
}

export type MessagesResponse = {
  day: string
  /** Of any day. */
  toDo: MessageResponse[]
  messages: MessageResponse[]
  /** Messages on these ways are only written down. */
  notLive: MessageWay[]
}

// ── Notifications ────────────────────────────────────────────────────────
/** What a message is about, the words of the backend. */
export type MessageKind =
  | 'booked' | 'pickup_planned' | 'return_planned' | 'on_the_way' | 'near' | 'count' | 'new_time' | 'cancelled' | 'nobody_home' | 'not_paid' | 'pieces' | 'condition' | 'question'
  | 'ready' | 'delivered' | 'payment' | 'payment_not_found' | 'pay_later' | 'refund' | 'credit' | 'own_change' | 'complaint' | 'answer' | 'stopped'
  | 'decide' | 'give_back' | 'to_check' | 'staff_pay' | 'late_tap' | 'no_place'
  | 'visits' | 'bag' | 'ironing' | 'stain' | 'cash' | 'wage'
  | 'account' | 'news'

/** Whether the owner wants to get this kind of message. */
export type OwnerMessageChoice = { kind: MessageKind; wanted: boolean }

export type NotificationResponse = {
  id: string
  title: string
  body: string
  type: string
  /** Null: an old one. */
  kind: MessageKind | null
  /** The order that it is about. */
  referenceId: string | null
  /** The single piece of this order that it is about. */
  pieceId: string | null
  /** This message on the website, for apps up to 0.2.0. Newer ones open every message themselves. */
  link: string | null
  read: boolean
  createdAt: string
}

// ── Admin: customers list + detail envelope ──────────────────────────────
export type CustomerSummary = {
  id: string
  fullName: string
  email: string | null
  phone: string | null
  active: boolean
  emailVerified: boolean
  createdAt: string
  orderCount: number
  totalSpent: number
  openIssues: number
  lastOrderAt?: string | null
}

export type CustomerListResponse = {
  content: CustomerSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export type CustomerDetailResponse = {
  id: string
  fullName: string
  email: string | null
  phone: string | null
  active: boolean
  emailVerified: boolean
  createdAt: string
  addresses: AddressResponse[]
  orderCount: number
  totalSpent: number
  openIssues: number
  orders: OrderResponse[]
  issues: IssueResponse[]
}

// ── Admin reports summary ────────────────────────────────────────────────
export type ReportSummaryResponse = {
  windowDays: number
  orderCount: number
  deliveredCount: number
  failedCount: number
  deliverySuccessPct?: number | null
  /** Money is null for those who may not see it. */
  grossRevenue: number | null
  refundedAmount: number | null
  netRevenue: number | null
  spent: number | null
  wages: number | null
  /** bKash that nobody has looked up yet. It is not in the revenue. */
  notChecked: number | null
  /** On the name of a delivery man, but not in the envelope. */
  missingCash: number | null
  averageOrderValue: number | null
  topServices: { name: string; quantity: number }[]
  topCollectors: { name: string; total: number; count: number }[]
  daily: { date: string; orders: number; revenue: number | null }[]
}
