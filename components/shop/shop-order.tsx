import { Ban } from 'lucide-react'
import { FinishPicture } from '@/components/orders/finish-picture'
import { SameDayMark } from '@/components/orders/same-day'
import { Badge } from '@/components/ui/status-badge'
import { dayInside, hourText } from '@/lib/days'
import { cn } from '@/lib/utils'
import { answerOf, asideText, careNames, here, isAside, pieceName, signsOf, tagText, toDo, together } from '@/lib/pieces'
import type { OrderStatus, ShopLine, ShopOrder, ShopPiece } from '@/types'

const overStatuses: OrderStatus[] = ['delivered', 'closed', 'cancelled']

/** The last four digits are what people call out to each other. */
export function OrderHeading({ order, children }: { order: Pick<ShopOrder, 'orderNumber' | 'dueDay' | 'dueTime' | 'late'> & { sameDay?: boolean; status?: OrderStatus }; children?: React.ReactNode }) {
  const cut = order.orderNumber.length - 4
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 aria-label={order.orderNumber}>
          <span className="text-sm">{order.orderNumber.slice(0, cut)}</span>
          <span className="text-2xl font-bold">{order.orderNumber.slice(cut)}</span>
        </h3>
        {order.status && overStatuses.includes(order.status) ? null : (
          <p className={cn('text-sm font-bold', order.late ? 'text-bad' : '')}>
            Goes back {dayInside(order.dueDay)}, {hourText(order.dueTime)}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {order.sameDay ? <SameDayMark /> : null}
        {order.late ? <Badge label="Late" tone="red" /> : null}
        {children}
      </div>
    </div>
  )
}

type ShopLinesProps = {
  lines: ShopLine[]
  /** In the hands of the washer or the ironer: big, and what is not for them stands apart */
  work?: 'cleaning' | 'ironing'
}

/** What has to be done, with hanger or fold as a picture, and every piece that needs care. */
export function ShopLines({ lines, work }: ShopLinesProps) {
  const big = Boolean(work)
  return (
    <ul className={cn('space-y-2', big && 'text-lg')}>
      {/* In the hands of a worker only what goes on together. The others are named, so that nobody works on them */}
      {big ? lines.flatMap((line) => here(line).filter(isAside).map((piece) => <li key={piece.id} className="font-bold text-warn">{`Leave aside: ${line.clothing}${piece.tag ? `, tag ${piece.tag}` : ''}. It ${asideText(piece)}.`}</li>)) : null}
      {lines.filter((line) => !work || toDo(line, work).length).map((line) => {
        const mine = work ? toDo(line, work) : here(line)
        const lost = line.pieces.filter((piece) => !here(line).includes(piece))
        const lostTags = tagText(lost.map((piece) => piece.tag))
        const special = here(line)
          .map((piece, index) => ({ piece, name: pieceName(piece, index), signs: wordsOf(piece) }))
          .filter(({ piece, signs }) => signs.length && mine.includes(piece))
        const tags = tagText(mine.map((piece) => piece.tag))
        return (
          <li key={line.itemId} className={big ? 'flex flex-wrap items-center gap-x-4' : undefined}>
            {big ? <FinishPicture finish={line.finish} big /> : null}
            <div className={big ? 'min-w-0 flex-1 basis-32' : undefined}>
              <strong>
                {mine.length} × {line.clothing}
              </strong>
              , {line.service} {big ? null : <FinishPicture finish={line.finish} />}
              {tags ? <span className="block text-sm">Tag {tags}</span> : null}
              {line.notes ? <span className="block typed">“{line.notes}”</span> : null}
              {special.map(({ piece, name, signs }) => (
                <span key={piece.id} className="block font-bold text-bad">
                  {name}: {signs.join(', ')}
                </span>
              ))}
              {lost.length ? <span className="block font-bold text-bad">{lostTags ? `${lost.length} missing: tag ${lostTags}` : `${lost.length} missing`}</span> : null}
            </div>
          </li>
        )
      })}
      {work ? lines.map((line) => <NotForMe key={line.itemId} line={line} work={work} />) : null}
    </ul>
  )
}

/** Everything that somebody has to know before the work on this piece begins. */
const wordsOf = (piece: ShopPiece) =>
  [piece.care && piece.care !== 'normal' ? careNames[piece.care] : null, ...signsOf(piece), answerOf(piece), isAside(piece) || piece.mark === 'refused' ? asideText(piece) : null].filter((word) => word !== null)

/** It lies with the others, but must not be washed or ironed. Grey and with a picture, because not everybody in the shop reads well. */
function NotForMe({ line, work }: { line: ShopLine; work: 'cleaning' | 'ironing' }) {
  const mine = toDo(line, work)
  const others = together(line).filter((piece) => !mine.includes(piece))
  if (!others.length) return null
  const tags = tagText(others.map((piece) => piece.tag))
  return (
    <li className="well flex items-center gap-x-4 px-2 py-2">
      <span className="flex w-20 shrink-0 justify-center text-muted">
        <Ban className="h-10 w-10" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <strong className="block text-lg">{work === 'cleaning' ? 'Do not wash' : 'Do not iron'}</strong>
        <span className="block">
          <strong>
            {others.length} × {line.clothing}
          </strong>
          , {line.service} <FinishPicture finish={line.finish} />
        </span>
        {tags ? <span className="block text-sm">Tag {tags}</span> : null}
        {others.map((piece, index) => {
          const words = wordsOf(piece)
          return words.length ? (
            <span key={piece.id} className="block text-sm font-bold">
              {pieceName(piece, index)}: {words.join(', ')}
            </span>
          ) : null
        })}
      </div>
    </li>
  )
}
