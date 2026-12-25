import type { SVGProps } from 'react'

/** The iron of the logo, in the line style of the other icons. */
export function IronIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M10 5h9a2.500 2.500 0 0 1 2.500 2.500v9A2.500 2.500 0 0 1 19 19H2.500C3.300 14.500 5.200 10.500 9 10.500h8" />
      <path d="M8.500 15h.01M12.500 15h.01M16.500 15h.01" />
    </svg>
  )
}
