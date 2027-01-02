import type { BlogCoverImage } from '@/lib/content/blog'
import { Photo } from './Photo'

type BlogCoverProps = {
  cover: BlogCoverImage
  sizes: string
  decorative?: boolean
  eager?: boolean
}

export function BlogCover({ cover, sizes, decorative, eager }: BlogCoverProps) {
  const alt = decorative ? '' : cover.alt
  const loading = eager ? 'eager' : 'lazy'
  const fetchPriority = eager ? 'high' : undefined

  return 'slot' in cover ? (
    <Photo
      slot={cover.slot}
      alt={alt}
      sizes={sizes}
      loading={loading}
      fetchPriority={fetchPriority}
    />
  ) : (
    <img
      className="g-photo"
      src={cover.src}
      alt={alt}
      width={1200}
      height={630}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
    />
  )
}
