import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { AppProviders } from '@/components/app-providers'
import { colorVariables } from '@/lib/colors'
import { font } from '@/lib/font'
import { languageOnServer } from '@/lib/language-server'
import { inLanguage, nameOf } from '@/lib/shop-name'
import { shopOnServer } from '@/lib/shop-server'
import { addressNow, publicAddress } from '@/lib/site-address'
import { siteTexts } from '@/lib/site-texts'
import { say } from '@/lib/words/words'
import './globals.css'
import 'leaflet/dist/leaflet.css'

/** A page writes only its own title. The name of the shop comes behind it. */
export async function generateMetadata(): Promise<Metadata> {
  const [shop, language] = [await shopOnServer(), await languageOnServer()]
  const name = nameOf(shop, language)
  const own = shop?.texts['search.text']
  const description = inLanguage(language, own?.english, own?.bangla) ?? say(siteTexts['search.text'], language)
  return {
    metadataBase: new URL(await addressNow()),
    robots: publicAddress ? undefined : { index: false },
    title: { default: name, template: `%s · ${name}` },
    description,
    manifest: '/manifest.webmanifest',
    // The name under the icon on the Home Screen of an iPhone. The icon is app/apple-icon.png
    appleWebApp: { title: shop?.name ?? 'IRONMAN' },
    openGraph: { title: name, description, type: 'website', images: [{ url: '/share-picture', width: 1200, height: 630, alt: name }] },
    twitter: { card: 'summary_large_image' }
  }
}

/** The colour of the page, so that the bar of the phone does not stand out. */
export const viewport: Viewport = { themeColor: '#ffffff' }

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await languageOnServer()
  const messages = (locale === 'bn' ? await import('../messages/bn.json') : await import('../messages/en.json')).default
  const shop = await shopOnServer()

  return (
    <html lang={locale} className={font.variable} style={colorVariables(shop)}>
      <body>
        <AppProviders locale={locale} messages={messages} shop={shop}>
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
