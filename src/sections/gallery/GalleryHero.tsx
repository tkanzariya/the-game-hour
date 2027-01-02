import { PageTop } from '@/components/site'
import { galleryData } from '@/data'

export default function GalleryHero() {
  const { headline, subheadline } = galleryData.page.hero
  return <PageTop title={headline} sub={subheadline} slot="gallery-hero" />
}
