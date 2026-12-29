import { markName } from '@/lib/shop'
import type { Care, PartStep, ShopLine, ShopPart, ShopPiece } from '@/types'

export const careNames: Record<Care, string> = { low_heat: 'Low heat, one dot', no_iron: 'Do not iron, only fold or hang', normal: 'Normal' }

/** Where a piece is or was, in the words of the backend. */
export const placeNames: Record<string, string> = {
  with_delivery_man_to_shop: 'On the way to the shop',
  not_opened: 'In the shop, bag not opened',
  sorted: 'Sorting',
  waiting_for_customer: 'Waits for the customer',
  cleaning: 'Cleaning',
  ironing: 'Ironing',
  final_check: 'Final check',
  packed: 'Packed',
  with_delivery_man_back: 'On the way to the customer',
  missing: 'Missing'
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

