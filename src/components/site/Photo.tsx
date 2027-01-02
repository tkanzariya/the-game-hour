import type { ImgHTMLAttributes } from 'react'
import { getPhoto } from '@/lib/photos'
import { cn } from '@/utils/cn'

type PhotoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet'> & {
  /** Dashboard photo slot, see src/data/image-keys.ts */
  slot: string
  alt: string
  /** How wide the photo is shown, so phones fetch a smaller file. */
  sizes: string
}

export function Photo({ slot, alt, sizes, className, ...rest }: PhotoProps) {
  const photo = getPhoto(slot)
  return (
    <img
      loading="lazy"
      decoding="async"
      {...rest}
      src={photo.src}
      srcSet={photo.srcSet}
      sizes={photo.srcSet ? sizes : undefined}
      width={photo.width}
      height={photo.height}
      alt={alt}
      className={cn('g-photo', className)}
    />
  )
}
