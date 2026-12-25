import localFont from 'next/font/local'

/**
 * One font for Bangla and English, the same as on the receipts (Ironman_Backend/src/main/resources/fonts), only packed smaller.
 * It lies here and not at another company, so the app has it without internet.
 */
export const font = localFont({
  src: [
    { path: '../app/fonts/noto-sans-bengali-400.woff2', weight: '400' },
    { path: '../app/fonts/noto-sans-bengali-700.woff2', weight: '700' }
  ],
  variable: '--font-noto',
  display: 'swap'
})
