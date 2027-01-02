import type { Testimonial } from '@/data/types'
import { getGoogleReviews } from '@/lib/content/testimonials'

type QuotesProps = { title: string; testimonials: Testimonial[] }

function Quote({ item }: { item: Testimonial }) {
  const name = item.name?.trim()
  const role = item.role?.trim()
  return (
    <figure>
      <blockquote>{item.review?.trim() || item.quote}</blockquote>
      <figcaption>
        <b>{name || item.attribution}</b>
        {name && role ? `, ${role}` : null}
      </figcaption>
    </figure>
  )
}

/** Our Google rating, after the client quotes saved in the dashboard (Testimonials) when there are any. */
export function Quotes({ title, testimonials }: QuotesProps) {
  const [first, ...more] = testimonials
  const google = getGoogleReviews()
  return (
    <section className="g-sec g-mist g-quote" id="testimonials">
      <div className="g-wrap">
        <h2 className="sr-only">{title}</h2>
        {first ? <Quote item={first} /> : null}
        {more.length > 0 ? (
          <div className="g-quote-more">
            {more.map((item) => (
              <Quote key={item.id} item={item} />
            ))}
          </div>
        ) : null}
        <div className="g-rating">
          <p>
            <b>{google.rating} out of 5</b> from {google.count} Google reviews
          </p>
          <a
            className="g-link"
            href={google.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {google.linkLabel}
          </a>
        </div>
      </div>
    </section>
  )
}
