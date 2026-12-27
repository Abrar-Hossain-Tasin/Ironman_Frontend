import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { AppFrame } from '@/components/app/app-frame'
import { font } from '@/lib/font'
import './globals.css'
import 'leaflet/dist/leaflet.css'

export const metadata: Metadata = { title: { default: 'IRONMAN Laundry', template: '%s · IRONMAN Laundry' } }

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' }

/** The app has no server behind its pages. So the language is chosen on the phone, and nothing is loaded from other companies. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn" className={font.variable}>
      <body>
        <AppFrame>{children}</AppFrame>
      </body>
    </html>
  )
}
