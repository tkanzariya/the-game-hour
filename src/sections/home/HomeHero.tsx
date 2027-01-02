import { Link } from 'react-router-dom'
import { Photo, SiteButton } from '@/components/site'
import { homeExperiencesPath } from '@/constants/routes'
import { getBundledImageUrl } from '@/lib/assets-internal'
import { getBookingLabel, getDefaultBookingUrl } from '@/lib/content/booking'
import { getHomeContent } from '@/lib/content/home'
import { getPhoto } from '@/lib/photos'

const PHOTO_SLOT = 'homepage-main'

/**
 * Three layers: the photo, the headline, and the host cut out of the same photo standing in front of it.
 * The cutout only fits the built-in photo, so an uploaded photo is shown without it.
 */
export default function HomeHero() {
  const { hero } = getHomeContent()

  return (
    <section className="g-hero-wrap" data-scene="pin" aria-label="Introduction">
      <span className="g-hero-mark" data-nav-clear />
      <div className="g-hero">
        <div className="g-stage">
          <Photo
            slot={PHOTO_SLOT}
            alt="A Game Hour host leading a crowd of children and parents on a lawn"
            sizes="max(100vw, 134vh)"
            loading="eager"
            fetchPriority="high"
            className="g-hero-bg"
          />
          <div className="g-hero-tint" />
        </div>
        <h1>
          {hero.headlinePrimary} <br />
          {hero.headlineAccent}
        </h1>
        {getPhoto(PHOTO_SLOT).uploaded ? null : (
          <div className="g-stage">
            <img
              className="g-hero-host"
              src={getBundledImageUrl('homepage/hero-host.webp')}
              alt=""
              width={640}
              height={960}
            />
          </div>
        )}
        <div className="g-hero-shade" />
        <div className="g-hero-foot">
          <div>
            <p className="g-hero-sub">
              {hero.taglineLines[0]} <br />
              {hero.taglineLines[1]}
            </p>
            <p>{hero.subheadline}</p>
          </div>
          <div className="g-hero-cta">
            <Link className="g-link" to={homeExperiencesPath}>
              {hero.exploreLabel}
            </Link>
            <SiteButton href={getDefaultBookingUrl()} arrow>
              {getBookingLabel('bookYourEvent')}
            </SiteButton>
          </div>
        </div>
      </div>
    </section>
  )
}
