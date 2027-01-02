import { Quotes } from '@/components/site'
import { getHomeTestimonials, getTestimonialsSection } from '@/lib/content/testimonials'

export default function HomeTestimonials() {
  return (
    <Quotes
      title={getTestimonialsSection('home').title}
      testimonials={getHomeTestimonials()}
    />
  )
}
