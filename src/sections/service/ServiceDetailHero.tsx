import { useViewTransitionState } from 'react-router-dom'
import { PageTop, SiteButton } from '@/components/site'
import { servicePath } from '@/constants/routes'
import type { Service } from '@/data/types'
import { getBookingLabel } from '@/lib/content/booking'
import { getContactInfo } from '@/lib/content/company'
import { resolveServiceCtaHref } from '@/lib/services'

export default function ServiceDetailHero({ service }: { service: Service }) {
  const moving = useViewTransitionState(servicePath(service.slug))
  return (
    <PageTop
      title={service.hero.headline}
      sub={service.hero.subheadline}
      slot={`${service.slug}-slider-1`}
      transitionName={moving ? 'g-card' : undefined}
    >
      <SiteButton href={resolveServiceCtaHref(service)} arrow>
        {service.cta.label}
      </SiteButton>
      <SiteButton href={getContactInfo().whatsappUrl} outline>
        {getBookingLabel('whatsappUs')}
      </SiteButton>
    </PageTop>
  )
}
