import type { CSSProperties } from 'react'
import { Link, useViewTransitionState } from 'react-router-dom'
import { Photo } from '@/components/site'
import { HOME_SECTIONS, servicePath } from '@/constants/routes'
import { getHomeContent } from '@/lib/content/home'
import { getServiceBySlug } from '@/lib/services'

/** Order on the page, how many of the 12 columns each tile takes, and its shape ("auto" follows its neighbour). */
const TILES: { slug: string; columns: number; ratio: string; wide?: boolean }[] = [
  { slug: 'corporate-games', columns: 7, ratio: '16/10', wide: true },
  { slug: 'birthday-games', columns: 5, ratio: 'auto' },
  { slug: 'traditional-games', columns: 4, ratio: '4/5' },
  { slug: 'wedding-or-haldi-games', columns: 4, ratio: '4/5' },
  { slug: 'school-and-collage-event', columns: 4, ratio: '4/5' },
  { slug: 'game-festival', columns: 6, ratio: '16/10', wide: true },
  { slug: 'social-gathering-games', columns: 3, ratio: 'auto' },
  { slug: 'bollywood-games', columns: 3, ratio: 'auto' },
]

function Tile({ slug, columns, ratio, wide }: (typeof TILES)[number]) {
  const to = servicePath(slug)
  // While this page opens or closes, the tile's photo and the page's top photo share a name and morph.
  const moving = useViewTransitionState(to)

  return (
    <Link
      to={to}
      viewTransition
      className={wide ? 'g-tile is-wide' : 'g-tile'}
      style={{ '--c': columns, '--r': ratio } as CSSProperties}
    >
      <Photo
        slot={`${slug}-title-card`}
        alt=""
        sizes={`(max-width: 800px) ${wide ? 100 : 50}vw, ${Math.round((columns / 12) * 100)}vw`}
        style={{ viewTransitionName: moving ? 'g-card' : undefined }}
      />
      <h3>{getServiceBySlug(slug)?.name}</h3>
    </Link>
  )
}

export default function HomeEventCategories() {
  const { experiences } = getHomeContent()
  return (
    <section className="g-sec" id={HOME_SECTIONS.experiences}>
      <div className="g-wrap">
        <div className="g-head">
          <h2 className="g-h2">{experiences.title}</h2>
          <p className="g-lead">{experiences.subtitle}</p>
        </div>
        <div className="g-tiles">
          {TILES.map((tile) => (
            <Tile key={tile.slug} {...tile} />
          ))}
        </div>
      </div>
    </section>
  )
}
