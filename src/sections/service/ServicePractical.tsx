import type { Service } from '@/data/types'
import { servicesData } from '@/lib/services'

/** The facts people ask for first: where, how long, what we bring and how to confirm. */
export default function ServicePractical({ service }: { service: Service }) {
  const { whereAreas, facts } = servicesData.practical
  const where = {
    title: 'Where',
    description: `${service.practical.where} ${whereAreas}`,
  }
  return (
    <section className="g-sec g-practical" id="details">
      <div className="g-wrap">
        <h2 className="g-h2">{service.practical.headline}</h2>
        <dl>
          {[where, ...facts].map(({ title, description }) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
