import { cn } from '@/lib/utils'
import type { Drawing } from '@/types'

/** Thick lines like the sign of the logo, with its three steam holes. All in a box of 360 x 270. */
const drawings: Record<Drawing, { lines: string; dots: [number, number][] }> = {
  iron: { lines: 'M167 46H282a40 40 0 0 1 40 40V189a40 40 0 0 1-40 40H50C64 176 92 121 142 121H264', dots: [[138, 176], [201, 176], [264, 176]] },
  van: { lines: 'M62 212H50a22 22 0 0 1-22-22V84a30 30 0 0 1 30-30H206V212H148M206 104h44a30 30 0 0 1 25 14l34 50a24 24 0 0 1 4 13v9a22 22 0 0 1-22 22H291', dots: [[77, 128], [117, 128], [157, 128]] },
  machine: { lines: 'M110 28H250a34 34 0 0 1 34 34V208a34 34 0 0 1-34 34H110a34 34 0 0 1-34-34V62a34 34 0 0 1 34-34ZM180 106a48 48 0 1 0 .100 0', dots: [[118, 68], [152, 68], [186, 68]] }
}
const wheels = [105, 248]

/** @param onDark White lines with red holes, for a dark blue place */
export function HeroDrawing({ drawing, onDark = false, className }: { drawing: Drawing; onDark?: boolean; className?: string }) {
  const { lines, dots } = drawings[drawing]
  return (
    <svg viewBox="0 0 360 270" className={cn('overflow-visible', className)} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={lines} className={onDark ? 'stroke-white' : 'stroke-ironman-red'} strokeWidth={drawing === 'iron' ? 30 : 22} />
      {drawing === 'van' ? wheels.map((x) => <circle key={x} cx={x} cy="214" r="25" className={onDark ? 'stroke-white' : 'stroke-ironman-navy'} strokeWidth="15" />) : null}
      {dots.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="12" className={onDark ? 'fill-ironman-red' : 'fill-ironman-navy'} />
      ))}
    </svg>
  )
}

/** Steam that rises, very light, behind words on a dark blue place. */
export function Steam({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" className={cn('pointer-events-none absolute inset-0 h-full w-full', className)} fill="none" stroke="#ffffff" strokeOpacity="0.07" strokeWidth="26" strokeLinecap="round" aria-hidden>
      {[40, 150, 260, 370, 480, 590].map((x) => (
        <path key={x} d={`M${x} 440c-46-60 46-110 0-170s46-110 0-170 46-110 0-170`} />
      ))}
    </svg>
  )
}
