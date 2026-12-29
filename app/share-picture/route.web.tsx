/** @jsxImportSource react */
// Plain React: the tool that draws the picture cannot take the elements that speak Bangla
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { nameOf } from '@/lib/shop-name'
import { shopOnServer } from '@/lib/shop-server'

export const dynamic = 'force-dynamic'

/** What Messenger and WhatsApp show beside a shared link, in the colours of the shop. In English: the tool that draws it cannot join Bangla letters. */
export async function GET() {
  const shop = await shopOnServer()
  const logo = shop?.logo ? null : await readFile(join(process.cwd(), 'public', 'Ironman-logo.png')).catch(() => null)
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', gap: 64, padding: 80, color: 'white', background: shop?.mainColor ?? '#231d5d' }}>
        {logo ? (
          <div style={{ display: 'flex', width: 300, height: 300, padding: 24, borderRadius: 40, background: 'white' }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={`data:image/png;base64,${logo.toString('base64')}`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
        ) : null}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 24 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.1 }}>{nameOf(shop, 'en')}</div>
          <div style={{ width: 120, height: 10, borderRadius: 5, background: shop?.accentColor ?? '#e32734' }} />
          <div style={{ fontSize: 38, lineHeight: 1.35 }}>Laundry, ironing and dry cleaning, with pickup and return at your door</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=3600' } }
  )
}
