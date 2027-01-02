import { getHomeContent } from '@/lib/content/home'

export default function HomeHowItWorks() {
  const { howItWorks } = getHomeContent()
  return (
    <section className="g-sec" id="how-it-works">
      <div className="g-wrap">
        <h2 className="g-h2">{howItWorks.title}</h2>
        <ol className="g-steps">
          {howItWorks.steps.map(({ title, description }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
