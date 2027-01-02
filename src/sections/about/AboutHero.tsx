import { PageTop } from '@/components/site'
import { aboutData } from '@/data'

export default function AboutHero() {
  const { headline, subheadline } = aboutData.hero
  return <PageTop title={headline} sub={subheadline} slot="about-hero" />
}
