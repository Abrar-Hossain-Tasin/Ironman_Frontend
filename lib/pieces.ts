import { markName } from '@/lib/shop'
import type { Care, PartStep, ShopLine, ShopOrder, ShopPart, ShopPiece } from '@/types'

export const careNames: Record<Care, string> = { low_heat: 'Low heat, one dot', no_iron: 'Do not iron, only fold or hang', normal: 'Normal' }

/** Where a piece is or was, in the words of the backend. */
export const placeNames: Record<string, string> = {
  with_delivery_man_to_shop: 'On the way to the shop',
  not_opened: 'In the shop, bag not opened',
  sorted: 'Sorted, waits for the work',
  waiting_for_customer: 'Waits for the customer',
  cleaning: 'Cleaning',
  ironing: 'Ironing',
  final_check: 'Final check',
  packed: 'Packed',
  with_delivery_man_back: 'On the way to the customer',
  missing: 'Missing',
  lost: 'Lost'
}

/** From the door of the customer through the shop and back, and at the end what nobody finds. */
export function inTheOrderOfTheWork<T extends { place: string }>(places: T[]) {
  const names = Object.keys(placeNames)
  return [...places].sort((one, other) => names.indexOf(one.place) - names.indexOf(other.place))
}

/**
 * The final check loads its list again and again. New orders come in where they are due, but nothing pushes in above the card
 * the packer is working on: what stood there stays there.
 */
export function inTheirPlace(before: ShopOrder[], next: ShopOrder[]) {
  const begun = (order: ShopOrder) => order.parts.some((part) => part.step === 'final_check' && part.lines.flatMap(here).some((piece) => piece.arrived))
  const now = before.flatMap((order) => next.filter((one) => one.orderId === order.orderId))
  const last = now.findLastIndex(begun)
  const above = now.slice(0, last + 1)
  return [...above, ...next.filter((order) => !above.includes(order))]
}

/** Of a part, what somebody has chosen on this phone and not sent. After "Washed" nobody thinks of it any more. */
export function notSentIn(part: ShopPart, notSent: string[]) {
  return part.lines.flatMap((line) => here(line).filter((piece) => notSent.includes(piece.id)).map((piece, index) => `${pieceName(piece, index)}, ${line.clothing}`))
}

/** In the shop and not lost. */
export function here(line: ShopLine) {
  return line.pieces.filter((piece) => piece.mark !== 'missing' && piece.mark !== 'lost')
}

/** It goes its own way: the others do not wait for it at every step. */
export function isAside(piece: ShopPiece) {
  return piece.mark === 'waiting' || piece.mark === 'again_cleaning' || piece.mark === 'again_ironing' || piece.later
}

/** What goes on together with one tap. */
export function together(line: ShopLine) {
  return here(line).filter((piece) => !isAside(piece))
}

/** What the washer or the ironer works on. The rest of {@link together} only lies with it. */
export function toDo(line: ShopLine, work: 'cleaning' | 'ironing') {
  return together(line).filter((piece) => piece.mark !== 'refused' && (work === 'cleaning' ? line.cleaned : line.ironed && piece.care !== 'no_iron'))
}

/** The photo has to be taken before the work. */
export function withoutPhoto(part: ShopPart) {
  return part.lines.flatMap(here).filter((piece) => piece.needsPhoto)
}

/** Nothing was done with it yet, so what is seen now was there before. */
export function isBeforeWork(piece: ShopPiece, step: PartStep) {
  return piece.mark === 'waiting' || step === 'sorted'
}

/** "101–104, 109" */
export function tagText(numbers: (number | null)[]) {
  const sorted = numbers.filter((number) => number !== null).sort((one, other) => one - other)
  const rows: [number, number][] = []
  sorted.forEach((number) => {
    const last = rows.at(-1)
    if (last && last[1] === number - 1) last[1] = number
    else rows.push([number, number])
  })
  return rows.map(([first, last]) => (first === last ? `${first}` : `${first}–${last}`)).join(', ')
}

/** "Tag 104", or without a tag "Piece 2". */
export function pieceName(piece: ShopPiece, index: number) {
  return piece.tag ? `Tag ${piece.tag}` : `Piece ${index + 1}`
}

/** What everybody has to know who takes this piece in the hands. */
export function signsOf(piece: ShopPiece) {
  return [...piece.marks.filter((mark) => mark !== 'other').map((mark) => markName(mark)), ...piece.notes.map((note) => `“${note}”`)]
}

/** What the customer has said about a stain. */
export function answerOf(piece: ShopPiece) {
  if (!piece.question?.answer) return null
  return piece.question.answer === 'yes' ? 'customer says yes' : piece.question.answer === 'no' ? 'customer says no, clean it gently' : 'no answer, clean it gently'
}

/** Why a piece is not with the others. */
/** @param me the name of who reads it. "by Shafiq" is strange for Shafiq */
export function asideText(piece: ShopPiece, me?: string) {
  if (piece.tooMuch) return 'more than at the door, the office asks the customer'
  if (piece.mark === 'waiting') return 'waits for the customer'
  if (piece.mark === 'again_cleaning') return piece.sentBack ? 'is cleaned again' : 'is cleaned on its own'
  if (piece.mark === 'again_ironing') return `${piece.sentBack ? 'is ironed again' : 'is ironed on its own'}${piece.ironer ? (piece.ironer === me ? ' by you' : ` by ${piece.ironer}`) : ''}`
  if (piece.mark === 'refused') return 'goes back without work'
  return 'comes after the parcel'
}

