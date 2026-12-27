import type { Config } from 'tailwindcss'

/**
 * The look since 2026-12-27: white boxes with a fine edge on a light page, one strong red for the next step, dark blue for words.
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
        page: '#f5f6f9',
        /** Boxes, fields and bars. */
        surface: '#ffffff',
        /** Around a box and between the lines of a list. */
        line: '#e2e5ee',
        /** Around a field, 3:1 against the page: it is seen in the sun too. */
        edge: '#838ba4',
        /** Text beside the important one. */
        muted: '#535b76',
        ironman: {
          navy: '#1B2454',
          'navy-dark': '#0f1530',
          red: '#D81B2A',
          /** For small red text, the brighter red cannot be read well on the page. */
          'red-dark': '#a81220',
          /** Behind something red: an icon, or the chosen one of several. */
          tint: '#fdeef0'
        },
        good: { DEFAULT: '#08522c', soft: '#e6f5ec' },
        warn: { DEFAULT: '#6b4e00', soft: '#fdf4d3' },
        bad: { DEFAULT: '#a81220', soft: '#fdebed' }
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 21, 48, 0.04), 0 2px 8px rgba(15, 21, 48, 0.04)',
        /** Lies above something else. */
        lift: '0 2px 6px rgba(15, 21, 48, 0.05), 0 18px 40px rgba(15, 21, 48, 0.12)',
        /** A bar that stays while the page moves below it. */
        dock: '0 0 0 1px rgba(15, 21, 48, 0.08), 0 8px 28px rgba(15, 21, 48, 0.16)',
        /** Above the page, for example an open box. */
        over: '0 24px 60px rgba(15, 21, 48, 0.35)',
        /** The chosen one of several: its edge is twice as thick. */
        chosen: 'inset 0 0 0 1px #D81B2A',
        /** The page of the menu where somebody is: a bar at its edge. */
        here: 'inset 3px 0 0 #D81B2A',
        'here-top': 'inset 0 3px 0 #D81B2A',
        'here-bottom': 'inset 0 -3px 0 #D81B2A'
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
