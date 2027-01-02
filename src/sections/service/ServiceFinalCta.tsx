import { Closing } from '@/components/site'
import type { Service } from '@/data/types'
import { resolveServiceCtaHref } from '@/lib/services'

export default function ServiceFinalCta({ service }: { service: Service }) {
  return (
    <Closing
      title={service.cta.headline}
      label={service.cta.label}
      href={resolveServiceCtaHref(service)}
      // The home page's closing photo is also in the wedding gallery.
      slot={
        service.slug === 'wedding-or-haldi-games' ? 'gallery-story-3' : 'homepage-hero'
      }
    />
  )
}
