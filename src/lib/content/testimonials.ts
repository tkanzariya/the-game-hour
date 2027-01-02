import testimonialsJson from '@/data/content/testimonials.json'
import {
  getCmsTestimonials,
  isCmsContentReachable,
  type CmsTestimonial,
} from '@/lib/cms-content'
import googleReviewsJson from '@/data/content/google-reviews.json'
import type {
  GoogleReviewsData,
  Service,
  Testimonial,
  TestimonialsData,
} from '@/data/types'

const testimonialsData = testimonialsJson as TestimonialsData

function mapCmsTestimonial(row: CmsTestimonial): Testimonial {
  const role = row.role.trim()
  const name = row.name.trim()
  return {
    id: row.id,
    quote: row.review,
    review: row.review,
    name,
    role,
    rating: row.rating,
    attribution: role ? `${name}, ${role}` : name,
    context: row.placement,
    serviceSlug: row.serviceSlug ?? undefined,
  }
}

function cmsTestimonials(): Testimonial[] {
  return getCmsTestimonials().map(mapCmsTestimonial)
}

/** Our rating on Google, kept by hand in google-reviews.json. */
export function getGoogleReviews(): GoogleReviewsData {
  return googleReviewsJson
}

export function getTestimonialsSection(context: 'home' | 'service') {
  return testimonialsData.sections[context]
}

export function getAllTestimonials(): Testimonial[] {
  if (isCmsContentReachable()) return cmsTestimonials()
  return []
}

export function getHomeTestimonials(): Testimonial[] {
  if (isCmsContentReachable()) {
    return cmsTestimonials().filter((t) => t.context === 'home')
  }
  return []
}

export function getTestimonialsByService(slug: string): Testimonial[] {
  if (isCmsContentReachable()) {
    return cmsTestimonials().filter(
      (t) => t.context === 'service' && t.serviceSlug === slug,
    )
  }
  return []
}

export function getServicePageTestimonials(service: Service): Testimonial[] {
  return getTestimonialsByService(service.slug)
}
