import { Photo } from '@/components/site'
import { getHomeContent } from '@/lib/content/home'

export default function HomeWhyUs() {
  const { whyUs } = getHomeContent()
  return (
    <section className="g-why g-split" id="why-us">
      <div className="g-split-photo">
        <Photo
          slot="bollywood-games-slider-1"
          alt="Colleagues cheering with their arms in the air"
          sizes="(max-width: 800px) 100vw, 50vw"
        />
      </div>
      <div className="g-split-copy">
        <h2 className="g-h2">{whyUs.title}</h2>
        <p className="g-lead">{whyUs.subtitle}</p>
        <dl className="g-list">
          {whyUs.reasons.map(({ title, description }) => (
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
