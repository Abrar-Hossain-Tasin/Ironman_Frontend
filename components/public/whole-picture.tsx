import { pictureUrl } from '@/lib/landing'
import { cn } from '@/lib/utils'

type WholePictureProps = {
  id: string
  /** What the picture says, for people who cannot see it. */
  alt?: string
  /** Its own size, so that the page keeps the place free until it is there. */
  width?: number | null
  height?: number | null
  className?: string
}

/** Nothing of the picture is cut off. The place beside it gets the colours of the picture. */
export function WholePicture({ id, alt = '', width, height, className }: WholePictureProps) {
  const address = pictureUrl(id)
  /* eslint-disable @next/next/no-img-element -- it comes from the backend, small already */
  return (
    <span className={cn('relative block w-full overflow-hidden bg-line', className)} style={{ aspectRatio: `${width ?? 4} / ${height ?? 3}` }}>
      <img src={address} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl" />
      <img src={address} alt={alt} className="absolute inset-0 h-full w-full object-contain" />
    </span>
  )
}
