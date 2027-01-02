import { useRef, type CSSProperties, type FocusEvent } from 'react'
import { Link } from 'react-router-dom'
import { ShotButton, shotRatio, type Shot } from '@/components/site'
import { ROUTES } from '@/constants/routes'
import { HOME_MOMENT_CMS_KEYS } from '@/data/image-keys'
import { getHomeContent } from '@/lib/content/home'

/** On wide screens the heading stays and the photos travel sideways as the page scrolls. Phones swipe. */
export default function HomeGalleryMoments() {
  const sectionRef = useRef<HTMLElement>(null)
  const { moments } = getHomeContent()
  const shots: Shot[] = HOME_MOMENT_CMS_KEYS.map((slot, index) => ({
    slot,
    alt: `${moments.captions[index]}, a Game Hour event`,
    caption: moments.captions[index],
  }))

  // Tabbing to a photo that is still off to the side: scroll the page to where it is in view.
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    const section = sectionRef.current
    const strip = event.currentTarget
    const pinned = section && section.offsetHeight > innerHeight * 2
    if (!pinned || !event.target.matches(':focus-visible')) return
    const share = Math.min(
      event.target.parentElement!.offsetLeft / (strip.offsetWidth - innerWidth),
      1,
    )
    const top = section.getBoundingClientRect().top + scrollY
    scrollTo({
      top: top + (section.offsetHeight - innerHeight) * (0.04 + share * 0.92),
    })
  }

  return (
    <section className="g-moments" id="moments" data-scene="pin" ref={sectionRef}>
      <div className="g-moments-pin">
        <div className="g-wrap g-row">
          <h2 className="g-h2">{moments.title}</h2>
          <Link className="g-link" to={ROUTES.gallery}>
            {moments.linkLabel}
          </Link>
        </div>
        <div className="g-strip" onFocus={onFocus}>
          {shots.map((shot, index) => (
            <figure key={shot.slot}>
              <ShotButton
                shots={shots}
                index={index}
                sizes="(max-width: 800px) 85vw, 60vw"
                style={{ '--r': shotRatio(shot.slot) } as CSSProperties}
              />
              <figcaption>{shot.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
