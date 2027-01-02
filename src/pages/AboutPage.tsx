import { Seo } from '@/components/Seo'
import {
  AboutBelieveInPlay,
  AboutFinalCta,
  AboutGallery,
  AboutHero,
  AboutStory,
} from '@/sections/about'
import { useSiteData } from '@/hooks/useSiteData'
import { ROUTES } from '@/constants/routes'
import { SITE } from '@/utils/constants'
import { buildSeo } from '@/utils/seo'
import { getSocialPreviewOgImageUrl } from '@/lib/seo/og-images'
import { ABOUT_META } from '@/lib/seo/page-meta'

const aboutSeo = buildSeo({
  ...ABOUT_META,
  canonical: `${SITE.url}${ROUTES.about}`,
  ogImage: getSocialPreviewOgImageUrl(),
})

export default function AboutPage() {
  useSiteData()
  return (
    <>
      <Seo {...aboutSeo} />
      <AboutHero />
      <AboutStory />
      <AboutBelieveInPlay />
      <AboutGallery />
      <AboutFinalCta />
    </>
  )
}
