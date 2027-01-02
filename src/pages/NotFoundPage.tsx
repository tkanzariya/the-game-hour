import { Seo } from '@/components/Seo'
import { PageTop, SiteButton } from '@/components/site'
import { homeExperiencesPath, ROUTES } from '@/constants/routes'
import { buildSeo } from '@/utils/seo'

type NotFoundPageProps = {
  /** When true, copy targets an unknown service slug rather than a generic missing page. */
  variant?: 'default' | 'service'
}

export default function NotFoundPage({ variant = 'default' }: NotFoundPageProps) {
  const isService = variant === 'service'

  const title = isService ? 'Experience not found' : 'Page not found'
  const description = isService
    ? 'It may have moved, or the link may be old. All eight experiences are on the home page.'
    : 'It may have moved, or the link may be old.'

  return (
    <>
      <Seo
        {...buildSeo({
          title,
          description,
          noIndex: true,
        })}
      />
      <PageTop
        title={isService ? 'We could not find that experience.' : 'This page sat out.'}
        sub={title}
        text={description}
      >
        <SiteButton href={homeExperiencesPath} arrow>
          See all experiences
        </SiteButton>
        <SiteButton href={ROUTES.home} outline>
          Back to home
        </SiteButton>
      </PageTop>
    </>
  )
}
