import type { Config } from 'tailwindcss'

/**
 * The Soft look, chosen by the client on 2026-12-25: the page and everything on it has one colour. Light from the top left lifts a
 * thing out of the page (shadow-out) or shows that it is pressed in (shadow-in). The classes made of it are in app/globals.css.
 */
const light = '#ffffff'
const shade = '#c2cae0'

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
        soft: {
          DEFAULT: '#e6eaf5',
          /** Between the lines of a list. */
          line: '#cbd3e8',
          /** Around a field, 3:1 against the page: it is seen in the sun too. */
          edge: '#7884b1'
        },
        /** Text beside the important one. */
        muted: '#4d5786',
        ironman: {
          navy: '#1B2454',
          'navy-dark': '#0f1530',
          red: '#D81B2A',
          /** For small red text, the brighter red cannot be read well on the page. */
          'red-dark': '#a81220'
        },
        good: { DEFAULT: '#08522c', soft: '#d5efdf' },
        warn: { DEFAULT: '#6b4e00', soft: '#fbefc4' },
        bad: { DEFAULT: '#a81220', soft: '#fbdfe2' }
      },
      boxShadow: {
        out: `10px 10px 22px ${shade}, -10px -10px 22px ${light}`,
        'out-sm': `6px 6px 13px ${shade}, -6px -6px 13px ${light}`,
        in: `inset 5px 5px 10px ${shade}, inset -5px -5px 10px ${light}`,
        'in-sm': `inset 3px 3px 6px ${shade}, inset -3px -3px 6px ${light}`,
        /** A groove in the page. */
        rail: 'inset 1px 1px 3px rgba(120, 132, 176, 0.5)',
        main: `7px 7px 16px #b9c2dc, -7px -7px 16px ${light}, inset 1px 1px 2px rgba(255, 255, 255, 0.35), inset -2px -2px 6px rgba(110, 8, 20, 0.3)`,
        'main-in': 'inset 5px 5px 10px #8f0e1a, inset -4px -4px 9px #ec4a58',
        /** The bar at the bottom of a phone. Lines of a list pass below it, so its edge has to be seen. */
        dock: `0 6px 20px rgba(27, 36, 84, 0.22), 0 0 0 1px ${shade}`,
        /** Above the page, for example an open box. */
        over: '0 24px 60px rgba(15, 21, 48, 0.4)'
      },
      borderRadius: { btn: '1.125rem' },
      /** The next step, and news that has to be seen. */
      backgroundImage: { main: 'linear-gradient(145deg, #df2a39, #bf1322)' },
      keyframes: {
        float: { '50%': { transform: 'translateY(-12px) rotate(-1.5deg)' } },
        rise: { '50%': { transform: 'translateY(-16px)' } },
        appear: { from: { opacity: '0', transform: 'translateY(14px)' } },
        fill: { from: { transform: 'scaleX(0)' } }
      },
      animation: {
        float: 'float 7s ease-in-out infinite',
        rise: 'rise 9s ease-in-out infinite',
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
