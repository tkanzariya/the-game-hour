import { Link } from 'react-router-dom'
import { ROUTES, homeExperiencesPath } from '@/constants/routes'
import { aboutData } from '@/data'

export default function AboutBelieveInPlay() {
  const { title, linkLabel, coach, pillars } = aboutData.believeInPlay
  return (
    <section className="g-sec g-mist" id="why-play">
      <div className="g-wrap g-faq">
        <div>
          <h2 className="g-h2">{title}</h2>
          <p className="mt-8">
            <Link className="g-link" to={homeExperiencesPath}>
              {linkLabel}
            </Link>
          </p>
          <p className="mt-6">
            {coach.text}{' '}
            <Link className="g-link" to={ROUTES.coachRegistration}>
              {coach.linkLabel}
            </Link>
          </p>
        </div>
        <dl className="g-list">
          {pillars.map(({ title: name, description }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
