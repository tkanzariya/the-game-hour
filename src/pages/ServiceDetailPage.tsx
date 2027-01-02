import NotFoundPage from '@/pages/NotFoundPage'
import { getServiceBySlug } from '@/lib/services'
import { Navigate, useParams } from 'react-router-dom'
import { servicePath, serviceSlugFromUrl, serviceUrlSlug } from '@/constants/routes'
import { Seo, JsonLd } from '@/components/Seo'
import { useSiteData } from '@/hooks/useSiteData'
import { getFaqsForService } from '@/lib/content/faqs'
import { getServiceCanonicalUrl, getServiceOgImageUrl } from '@/lib/services'
import { getServiceMeta } from '@/lib/seo/page-meta'
import { buildFaqPageSchema } from '@/lib/seo/structured-data'
import ServiceDetailHero from '@/sections/service/ServiceDetailHero'
import ServiceFaq from '@/sections/service/ServiceFaq'
import ServiceFinalCta from '@/sections/service/ServiceFinalCta'
import ServiceGallery from '@/sections/service/ServiceGallery'
import ServiceIntro from '@/sections/service/ServiceIntro'
import ServicePractical from '@/sections/service/ServicePractical'
import ServiceRelated from '@/sections/service/ServiceRelated'
import ServiceTestimonials from '@/sections/service/ServiceTestimonials'
import ServiceWhyChoose from '@/sections/service/ServiceWhyChoose'
import { buildSeo } from '@/utils/seo'

export default function ServiceDetailPage() {
  useSiteData()
  const { slug } = useParams<{ slug: string }>()
  const service = getServiceBySlug(serviceSlugFromUrl(slug))

  if (!service) {
    return <NotFoundPage variant="service" />
  }

  // Old address of a renamed page: send it to the current one.
  if (slug !== serviceUrlSlug(service.slug)) {
    return <Navigate to={servicePath(service.slug)} replace />
  }

  const meta = getServiceMeta(service.slug)
  const seo = buildSeo({
    title: meta?.title ?? service.name,
    description: meta?.description ?? service.shortDescription,
    canonical: getServiceCanonicalUrl(service.slug),
    ogImage: getServiceOgImageUrl(service.slug),
  })

  const faqSchema = buildFaqPageSchema(getFaqsForService(service.slug))

  return (
    <>
      <Seo {...seo} />
      <JsonLd data={faqSchema} />
      <ServiceDetailHero service={service} />
      <ServiceIntro service={service} />
      <ServicePractical service={service} />
      <ServiceGallery service={service} />
      <ServiceWhyChoose service={service} />
      <ServiceTestimonials service={service} />
      <ServiceFaq service={service} />
      <ServiceRelated service={service} />
      <ServiceFinalCta service={service} />
    </>
  )
}
