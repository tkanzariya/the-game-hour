import type { Service } from '@/data/types'

export default function ServiceWhyChoose({ service }: { service: Service }) {
  return (
    <section className="g-sec g-mist" id="why-choose">
      <div className="g-wrap g-faq">
        <h2 className="g-h2">What you get</h2>
        <dl className="g-list">
          {service.sellingPoints.map(({ title, description }) => (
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
