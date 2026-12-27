import Image from 'next/image'
import { cn } from '@/lib/utils'

/** @param onDark All in white, because its dark blue cannot be seen there */
export function Logo({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  return <Image src="/Ironman-logo.png" alt="IRONMAN" width={1216} height={320} sizes="180px" priority className={cn('h-auto w-40', onDark && 'brightness-0 invert', className)} />
}
