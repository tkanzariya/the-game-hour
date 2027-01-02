import type { BlogCoverImage } from '@/lib/content/blog'
import { getPhoto } from '@/lib/photos'

type BlogCoverProps = {
  cover: BlogCoverImage
  sizes: string
  decorative?: boolean
  eager?: boolean
  transitionName?: string
}

function getCoverSource(cover: BlogCoverImage) {
  if ('src' in cover) {
    return {
      src: cover.src,
      srcSet: `${cover.preview} 480w, ${cover.medium} 800w, ${cover.src} 1200w`,
      width: 1200,
      height: 630,
    }
  }

  const photo = getPhoto(cover.slot)
  if (photo.uploaded || photo.width <= 480) return photo
  return {
    ...photo,
    srcSet: `${cover.preview} 480w, ${photo.srcSet ?? `${photo.src} ${photo.width}w`}`,
  }
}

export function BlogCover({
  cover,
  sizes,
  decorative,
  eager,
  transitionName,
}: BlogCoverProps) {
  const { src, srcSet, width, height } = getCoverSource(cover)

  return (
    <img
      className="g-photo"
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={decorative ? '' : cover.alt}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : undefined}
      style={{ viewTransitionName: transitionName }}
    />
  )
}
