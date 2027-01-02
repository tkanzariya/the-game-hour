import { Closing } from '@/components/site'
import { galleryData } from '@/data'

export default function GalleryFinalCta() {
  return <Closing title={galleryData.page.finalCta.headline} slot="homepage-hero" />
}
