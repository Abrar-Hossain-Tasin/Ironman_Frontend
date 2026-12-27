'use client'

import Image from 'next/image'
import { logoUrl, useShop, useShopName } from '@/lib/shop'
import { cn } from '@/lib/utils'

/** @param onDark All in white, because its dark blue cannot be seen there */
export function Logo({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  const own = useShop()?.logo
  const name = useShopName()
  if (!own) return <Image src="/Ironman-logo.png" alt={name} width={1216} height={320} sizes="180px" priority className={cn('h-auto w-40', onDark && 'brightness-0 invert', className)} />
  // Every logo gets the place of the first one, so nothing on the page moves. One that nobody can see through needs something white behind it on a dark page
  const isPlate = onDark && !own.clear
  return (
    // eslint-disable-next-line @next/next/no-img-element -- it comes from the backend, and it never changes
    <img src={logoUrl(own.id)} alt={name} width={own.width} height={own.height} translate="no" className={cn(isPlate ? 'h-12 w-auto max-w-40 rounded-lg bg-white p-1.5 object-contain' : 'aspect-[3.8] w-40 object-contain', !isPlate && !className?.includes('mx-auto') && 'object-left', onDark && own.clear && 'brightness-0 invert', !isPlate && className)} />
  )
}
