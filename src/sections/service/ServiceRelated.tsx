import { Link } from 'react-router-dom'
import { servicePath } from '@/constants/routes'
import type { Service } from '@/data/types'
import { getServiceBySlug, servicesData } from '@/lib/services'

/** Three other event types, so no service page is a dead end. */
export default function ServiceRelated({ service }: { service: Service }) {
  return (
    <section className="g-sec g-mist" id="related">
      <div className="g-wrap g-faq">
        <h2 className="g-h2">{servicesData.practical.relatedTitle}</h2>
        <ul className="g-also">
          {service.related.map((slug) => {
            const other = getServiceBySlug(slug)
            return other ? (
              <li key={slug}>
                <Link to={servicePath(slug)}>
                  <b>{other.name}</b>
                  <span>{other.shortDescription}</span>
                </Link>
              </li>
            ) : null
          })}
        </ul>
      </div>
    </section>
  )
}
