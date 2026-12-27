// The name, the look, the texts and the lists of the shop, as the office has written them.
import type { ChangeResponse, PartKind } from '@/types'

/** What is empty is shown as the pages bring it. */
export type ShopFace = {
  name: string | null
  nameBn: string | null
  tagline: string | null
  taglineBn: string | null
  address: string | null
  addressBn: string | null
  city: string | null
  cityBn: string | null
  /** The dark one, for large areas. */
  mainColor: string | null
  /** For buttons and small signs. */
  accentColor: string | null
  logo: ShopLogo | null
  /** Own texts of the website by their key, see lib/site-texts.ts. */
  texts: Record<string, OwnText>
  /** What can be seen on a piece, also what nobody can choose any more. */
  marks: { code: string; name: string; nameBn: string; fixed: boolean; offered: boolean }[]
}

/** clear: one can see through its background, so it can be shown in white on a dark one. */
export type ShopLogo = { id: string; width: number; height: number; clear: boolean }
/** shown false: the page leaves it out. */
export type OwnText = { english: string | null; bangla: string | null; shown: boolean }

export type IdentityResponse = { shop: ShopFace; changes: ChangeResponse[] }

export type TextVersion = OwnText & { key: string; at: string; by: string; reason: string }
export type TextsResponse = { now: TextVersion[]; before: TextVersion[] }

/** since: the day of the last change. Everything null: the policy stands as the pages bring it. */
export type PolicyResponse = { english: string | null; bangla: string | null; since: string | null }

export type MessageLine = { key: string; title: boolean; places: string[]; standard: string; standardBn: string; own: string | null; ownBn: string | null }
export type MessagesResponse = { occasions: { name: string; sms: boolean; lines: MessageLine[] }[] }

export type ListWord = { code: string; name: string; nameBn: string; fixed: boolean; offered: boolean; displayOrder: number }
export type ListsResponse = { expenses: ListWord[]; marks: ListWord[]; changes: ChangeResponse[] }

export type WorkIconName = 'wash' | 'wash_iron' | 'iron' | 'dry_clean' | 'steam' | 'home' | 'shoe' | 'bag' | 'star'
export type ServiceResponse = {
  id: string
  name: string
  nameBn: string
  description: string | null
  descriptionBn: string | null
  icon: WorkIconName
  part: PartKind
  needsCleaning: boolean
  needsIroning: boolean
  days: number
  sameDayHours: number | null
  offered: boolean
  displayOrder: number
}
