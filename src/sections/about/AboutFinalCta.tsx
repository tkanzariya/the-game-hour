import { Closing } from '@/components/site'
import { aboutData } from '@/data'

export default function AboutFinalCta() {
  return <Closing title={aboutData.finalCta.headline} slot="homepage-hero" />
}
