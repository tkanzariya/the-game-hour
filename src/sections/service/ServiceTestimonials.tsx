import { Quotes } from '@/components/site'
import type { Service } from '@/data/types'
import {
  getServicePageTestimonials,
  getTestimonialsSection,
} from '@/lib/content/testimonials'

export default function ServiceTestimonials({ service }: { service: Service }) {
  return (
    <Quotes
      title={getTestimonialsSection('service').title}
      testimonials={getServicePageTestimonials(service)}
    />
  )
}
