import Image from 'next/image'
import { cn } from '@/lib/utils'

export function Logo({ className }: { className?: string }) {
  return <Image src="/Ironman-logo.png" alt="IRONMAN" width={1216} height={320} sizes="180px" priority className={cn('h-auto w-40', className)} />
}
