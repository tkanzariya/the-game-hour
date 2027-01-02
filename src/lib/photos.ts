import { IMAGE_KEY_REGISTRY, resolveCanonicalCmsKey } from '@/data/image-keys'
import sizes from '@/data/photo-sizes.json'
import twins from '@/data/photo-twins.json'
import { getBundledImageUrl } from '@/lib/assets-internal'
import { getImageByKey } from '@/lib/cms-images'

/** Phone-size copies of the built-in photos (scripts/photo-variants.mjs). */
const smallModules = import.meta.glob<string>('../assets/images-sm/**/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
const smallByPath = new Map(
  Object.entries(smallModules).map(([file, url]) => [
    file.replace(/^.*\/images-sm\//, ''),
    url,
  ]),
)
const sizeByPath = sizes as unknown as Record<string, [number, number]>
const twinByPath: Record<string, string | undefined> = twins

export type Photo = {
  /** The same for every slot that shows this picture, even from a different file. */
  id: string
  src: string
  srcSet?: string
  width: number
  height: number
  /** True when it was uploaded in the dashboard, false for the photo built into the site. */
  uploaded: boolean
}

/** The photo for a dashboard slot: the upload when there is one, otherwise the built-in photo. */
export function getPhoto(key: string): Photo {
  const src = getImageByKey(key)
  const path = IMAGE_KEY_REGISTRY[resolveCanonicalCmsKey(key)]?.fallback
  const size = path ? sizeByPath[path] : undefined

  if (!path || src !== getBundledImageUrl(path)) {
    // Uploads come with their own smaller copies (cms/api/img.php). Their shape is not known here: assume 3:2.
    const copy = /^(\/media\/.+-)\d+(\.webp\?v=\w+)$/.exec(src)
    return {
      id: src,
      src,
      srcSet: copy
        ? [480, 800, 1200, 1600].map((w) => `${copy[1]}${w}${copy[2]} ${w}w`).join(', ')
        : undefined,
      width: 1200,
      height: 800,
      uploaded: true,
    }
  }

  const small = smallByPath.get(path)
  const [width, height] = size ?? [1200, 800]
  return {
    id: twinByPath[path] ?? path,
    src,
    srcSet: small ? `${small} 720w, ${src} ${width}w` : undefined,
    width,
    height,
    uploaded: false,
  }
}
