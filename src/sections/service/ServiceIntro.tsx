import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { WordBlocks } from '@/components/site'
import { ROUTES } from '@/constants/routes'
import type { Service } from '@/data/types'
import { blogCategories } from '@/lib/content/blog'

/** Text stays readable on every tile colour: white on the dark ones, navy on the rest. */
const WHITE_TEXT_ON = ['blue', 'purple']

/** A band in the service's own tile colour, with its word on letter blocks. */
export default function ServiceIntro({ service }: { service: Service }) {
  const { word, color } = service.tile
  const relatedBlog = Object.entries(blogCategories).find(
    ([, category]) => category.service === service.slug,
  )
  const style = {
    '--c': `var(--${color})`,
    '--on': WHITE_TEXT_ON.includes(color) ? '#fff' : 'var(--ink-deep)',
  } as CSSProperties

  return (
    <section className="g-band g-drop" data-scene="entry" style={style}>
      <div className="g-wrap">
        <div>
          <WordBlocks word={word} />
          <h2 className="g-h2">{service.intro.headline}</h2>
        </div>
        <div className="g-band-copy">
          {service.intro.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <p className="g-good">
            <b>Good for</b> {service.eventTypes.join(', ')}
          </p>
          {relatedBlog && (
            <p>
              <Link className="g-link" to={`${ROUTES.blog}#${relatedBlog[0]}`}>
                {relatedBlog[1].heading}
              </Link>
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
