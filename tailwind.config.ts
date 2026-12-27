import type { Config } from 'tailwindcss'

/**
 * The look of the shop's business card, since 2026-12-27: dark blue for what is big, white for what is worked on, and red only in
 * small places, for the next step and the one word that counts. Red and blue are measured on the card.
 * The classes made of it are in app/globals.css.
 */
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  // A finger has no hover. Without this a button stays lit after the tap
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-noto)', 'Noto Sans Bengali', 'Nirmala UI', 'system-ui', 'sans-serif']
      },
      // Bangla letters are finer than English ones and reach further up and down
      fontSize: {
        xs: ['0.8125rem', '1.2rem'],
        sm: ['0.9375rem', '1.45rem'],
        base: ['1rem', '1.6rem'],
        lg: ['1.125rem', '1.7rem'],
        xl: ['1.25rem', '1.8rem'],
        '2xl': ['1.5rem', '2.1rem'],
        '3xl': ['1.875rem', '2.5rem'],
        '4xl': ['2.25rem', '2.9rem'],
        '5xl': ['3rem', '3.8rem']
      },
      colors: {
        /** Behind the boxes, and for quiet areas inside of them. */
        page: '#f5f5fa',
        /** Boxes, fields and bars. */
        surface: '#ffffff',
        /** Around a box and between the lines of a list. */
        line: '#e3e2ee',
        /** Around a field, 3:1 against the page: it is seen in the sun too. */
        edge: 'rgb(var(--edge) / <alpha-value>)',
        /** Text beside the important one. */
        muted: 'rgb(var(--muted) / <alpha-value>)',
        ironman: {
          /** The back of the card. White on it is 15:1. The values stand in app/globals.css, and the owner can choose others. */
          navy: 'rgb(var(--navy) / <alpha-value>)',
          /** Only for what has to stand out from it, for example the phone on the landing page. */
          'navy-dark': 'rgb(var(--navy-dark) / <alpha-value>)',
          /** White on it is 4.5:1, just enough. So it does not get lighter. */
          red: 'rgb(var(--red) / <alpha-value>)',
          /** For small red text, the brighter red cannot be read well on the page. */
          'red-dark': 'rgb(var(--red-dark) / <alpha-value>)',
          /** Behind something red: an icon, or the chosen one of several. */
          tint: 'rgb(var(--tint) / <alpha-value>)'
        },
        /** Around something that is wrong or late. It stays red, whatever colours the shop has. Words have "bad". */
        alarm: '#E32734',
        good: { DEFAULT: '#08522c', soft: '#e6f5ec' },
        warn: { DEFAULT: '#6b4e00', soft: '#fdf4d3' },
        bad: { DEFAULT: '#b0141f', soft: '#fdebec' }
      },
      boxShadow: {
        card: '0 1px 2px rgb(var(--navy) / 0.04), 0 2px 8px rgb(var(--navy) / 0.04)',
        /** Lies above something else. */
        lift: '0 2px 6px rgb(var(--navy) / 0.05), 0 18px 40px rgb(var(--navy) / 0.12)',
        /** A bar that stays while the page moves below it. */
        dock: '0 0 0 1px rgb(var(--navy) / 0.08), 0 8px 28px rgb(var(--navy) / 0.16)',
        /** Above the page, for example an open box. */
        over: '0 24px 60px rgb(var(--navy) / 0.35)',
        /** The chosen one of several: its edge is twice as thick. */
        chosen: 'inset 0 0 0 1px rgb(var(--red))',
        /** The page of the menu where somebody is: a bar at its edge. */
        here: 'inset 3px 0 0 rgb(var(--red))',
        'here-top': 'inset 0 3px 0 rgb(var(--red))',
        'here-bottom': 'inset 0 -3px 0 rgb(var(--red))'
      },
      // With letters of double size on a small phone the space around them does not grow too, or nothing is left for the words.
      // With usual letters these are the sizes of Tailwind, on every screen from 320 px
      spacing: {
        3: 'min(0.75rem, 3.75vw)',
        4: 'min(1rem, 5vw)',
        5: 'min(1.25rem, 6.25vw)',
        6: 'min(1.5rem, 7.5vw)',
        8: 'min(2rem, 10vw)'
      },
      borderRadius: { btn: '0.5rem' },
      keyframes: {
        float: { '50%': { transform: 'translateY(-8px)' } },
        appear: { from: { opacity: '0', transform: 'translateY(14px)' } },
        fill: { from: { transform: 'scaleX(0)' } }
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        appear: 'appear .45s cubic-bezier(.16, 1, .3, 1)',
        /** A box that somebody waits for. */
        pop: 'appear .2s ease-out',
        /** How long a slide of the landing page stays. */
        fill: 'fill 7s linear'
      }
    }
  },
  plugins: []
}

export default config
