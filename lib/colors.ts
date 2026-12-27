/** The colours of the shop. Tailwind and app/globals.css take them from the variables that are named here. */
type Parts = [number, number, number]

const partsOf = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as Parts
const hexOf = (parts: number[]) => `#${parts.map((part) => Math.round(part).toString(16).padStart(2, '0')).join('')}`

/** From 0 for black to 1 for white, as eyes see it. */
function brightness(hex: string) {
  const [red, green, blue] = partsOf(hex).map((part) => part / 255).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4))
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/** From 1, the same, to 21, black on white. */
export function contrast(one: string, other: string) {
  const [more, less] = [brightness(one), brightness(other)].sort((a, b) => b - a)
  return (more + 0.05) / (less + 0.05)
}

/** Words need this much, says the standard for everybody's eyes (WCAG AA). The backend asks for the same. */
export const READABLE = 4.5
/** Signs and blocks need less. */
export const SEEN = 3

export const isColor = (text: string) => /^#[0-9a-f]{6}$/i.test(text)

/** @param share of the other colour, from 0 to 1 */
const mixed = (hex: string, other: string, share: number) => {
  const [one, two] = [partsOf(hex), partsOf(other)]
  return hexOf(one.map((part, index) => part + (two[index] - part) * share))
}

/** The card of the shop. The same values stand at the top of app/globals.css. */
export const standardColors = { main: '#231d5d', accent: '#e32734' }

/** What is made of the two colours that somebody has chosen. Small words need a darker accent than a button. */
export function shadesOf(main: string, accent: string) {
  let small = accent
  for (let share = 0.1; contrast(small, '#f5f5fa') < 5.5 && share <= 1; share += 0.05) small = mixed(accent, '#000000', share)
  /** The main colour, as light as it can be and still this clear on the page. A light main colour gets darker for it. */
  const quiet = (needed: number) => {
    let found = main
    for (let share = 0.02; share < 1 && contrast(mixed(main, '#ffffff', share), '#f5f5fa') >= needed; share += 0.02) found = mixed(main, '#ffffff', share)
    for (let share = 0.02; share < 1 && contrast(found, '#f5f5fa') < needed; share += 0.02) found = mixed(main, '#000000', share)
    return found
  }
  return { muted: quiet(6), edge: quiet(3.2), navy: main, 'navy-dark': mixed(main, '#000000', 0.38), red: accent, 'red-dark': small === accent ? mixed(accent, '#000000', 0.15) : small, tint: mixed(accent, '#ffffff', 0.92) }
}

/** For the style of the whole page. Empty: the colours of app/globals.css count. */
export function colorVariables(chosen: { mainColor: string | null; accentColor: string | null } | null): Record<string, string> {
  if (!chosen?.mainColor && !chosen?.accentColor) return {}
  const shades = shadesOf(chosen.mainColor ?? standardColors.main, chosen.accentColor ?? standardColors.accent)
  const own = Object.entries(shades).filter(([name]) => (['navy', 'navy-dark', 'muted', 'edge'].includes(name) ? chosen.mainColor : chosen.accentColor))
  return Object.fromEntries(own.map(([name, hex]) => [`--${name}`, partsOf(hex).join(' ')]))
}
