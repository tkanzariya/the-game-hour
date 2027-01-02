import { Seo } from '@/components/Seo'
import {
  GalleryBrowseExperience,
  GalleryEvents,
  GalleryFinalCta,
  GalleryHero,
  GalleryStories,
} from '@/sections/gallery'
import { useSiteData } from '@/hooks/useSiteData'
import { ROUTES } from '@/constants/routes'
import { SITE } from '@/utils/constants'
import { buildSeo } from '@/utils/seo'
import { getGalleryOgImageUrl } from '@/lib/seo/og-images'
import { GALLERY_META } from '@/lib/seo/page-meta'

const gallerySeo = buildSeo({
  ...GALLERY_META,
  canonical: `${SITE.url}${ROUTES.gallery}`,
  ogImage: getGalleryOgImageUrl(),
})

export default function GalleryPage() {
  useSiteData()
  return (
    <>
      <Seo {...gallerySeo} />
      <GalleryHero />
      <GalleryBrowseExperience />
      <GalleryStories />
      <GalleryEvents />
      <GalleryFinalCta />
    </>
  )
}
