import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { AppFrame } from '@/components/app/app-frame'
import './globals.css'
import 'leaflet/dist/leaflet.css'

export const metadata: Metadata = { title: 'IRONMAN Laundry' }

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#1B2454' }

/** The app has no server behind its pages. So the language is chosen on the phone, and nothing is loaded from other companies. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="font-body antialiased">
        <AppFrame>{children}</AppFrame>
      </body>
    </html>
  )
}
