import { cn } from '@/lib/utils'
import type { Drawing } from '@/types'

/** Thick lines that stand out of the page, with the three red steam holes of the logo. All in a box of 360 x 270. */
const drawings: Record<Drawing, { lines: string; dots: [number, number][] }> = {
  iron: { lines: 'M167 46H282a40 40 0 0 1 40 40V189a40 40 0 0 1-40 40H50C64 176 92 121 142 121H264', dots: [[138, 176], [201, 176], [264, 176]] },
  van: { lines: 'M62 212H50a22 22 0 0 1-22-22V84a30 30 0 0 1 30-30H206V212H148M206 104h44a30 30 0 0 1 25 14l34 50a24 24 0 0 1 4 13v9a22 22 0 0 1-22 22H291', dots: [[77, 128], [117, 128], [157, 128]] },
  machine: { lines: 'M110 28H250a34 34 0 0 1 34 34V208a34 34 0 0 1-34 34H110a34 34 0 0 1-34-34V62a34 34 0 0 1 34-34ZM180 106a48 48 0 1 0 .100 0', dots: [[118, 68], [152, 68], [186, 68]] }
}
const wheels = [105, 248]

export function HeroDrawing({ drawing, className }: { drawing: Drawing; className?: string }) {
  const { lines, dots } = drawings[drawing]
  return (
    <svg viewBox="0 0 360 270" className={cn('raised overflow-visible', className)} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={lines} className="stroke-soft" strokeWidth={drawing === 'iron' ? 38 : 30} />
      <path d={lines} className="stroke-white/60" strokeWidth={drawing === 'iron' ? 18 : 12} transform="translate(-2 -3)" />
      {drawing === 'van' ? wheels.map((x) => <circle key={x} cx={x} cy="214" r="27" className="fill-soft stroke-ironman-navy" strokeWidth="13" />) : null}
      {dots.map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="13" className="fill-ironman-red" />
          <ellipse cx={x - 4} cy={y - 5} rx="4.500" ry="3" fill="#ff9aa2" opacity="0.8" />
        </g>
      ))}
    </svg>
  )
}

const balls = ['left-[4%] top-[14%] h-[17%]', 'left-[24%] top-[2%] h-[8%]', 'left-[12%] top-[42%] h-[4%]', 'right-[2%] bottom-[12%] h-[12%]', 'right-[17%] bottom-[2%] h-[5%]']

/** A few balls around the drawing. They move slowly, unless the phone asks for no movement. */
export function Balls({ className }: { className?: string }) {
  return balls.map((place, index) => (
    <span key={place} className={cn('absolute aspect-square animate-rise rounded-full bg-soft shadow-out-sm', place, className)} style={{ animationDelay: `${index * -1.7}s` }} aria-hidden />
  ))
}
