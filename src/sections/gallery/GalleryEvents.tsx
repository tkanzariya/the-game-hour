import { Link } from 'react-router-dom'
import { servicePath } from '@/constants/routes'
import { galleryData } from '@/data'
import { getAllServices } from '@/lib/services'

/** Every event type with a link to its page. */
export default function GalleryEvents() {
  const { title, text } = galleryData.page.events
  return (
    <section className="g-sec" id="events">
      <div className="g-wrap g-faq">
        <div>
          <h2 className="g-h2">{title}</h2>
          <p className="g-lead mt-6">{text}</p>
        </div>
        <ul className="g-also">
          {getAllServices().map(({ slug, name, shortDescription }) => (
            <li key={slug}>
              <Link to={servicePath(slug)}>
                <b>{name}</b>
                <span>{shortDescription}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
