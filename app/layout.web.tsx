import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { cookies } from 'next/headers'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { AppProviders } from '@/components/app-providers'
import { font } from '@/lib/font'
import './globals.css'
import 'leaflet/dist/leaflet.css'

const description = 'Professional laundry, ironing and dry cleaning in Dhaka, with pickup and return at your door.'

export const metadata: Metadata = {
  title: 'IRONMAN Laundry',
  description,
  manifest: '/manifest.webmanifest',
  // The name under the icon on the Home Screen of an iPhone. The icon is app/apple-icon.png
  appleWebApp: { title: 'IRONMAN' },
  openGraph: { title: 'IRONMAN Laundry', description, type: 'website' }
}

/** The colour of the page, so that the bar of the phone does not stand out. */
export const viewport: Viewport = { themeColor: '#ffffff' }

const supportedLocales = ['en', 'bn'] as const
type SupportedLocale = (typeof supportedLocales)[number]

async function getMessages(locale: SupportedLocale) {
  return (await import(`../messages/${locale}.json`)).default
}

async function getLocale(): Promise<SupportedLocale> {
  const value = (await cookies()).get('IRONMAN_LOCALE')?.value
  return supportedLocales.includes(value as SupportedLocale) ? (value as SupportedLocale) : 'bn'
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale()
  const messages = await getMessages(locale)

  return (
    <html lang={locale} className={font.variable}>
      <body>
        <AppProviders locale={locale} messages={messages}>
          {children}
        </AppProviders>
        {/* Only Vercel has the files that these two ask for. On every other host each page would look for them and find nothing */}
        {process.env.VERCEL ? (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        ) : null}
      </body>
    </html>
  )
}
