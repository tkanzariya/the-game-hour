import { getSiteMetrics } from '@/lib/site-stats'

export default function HomeTrustedStats() {
  return (
    <section className="g-facts" id="trusted" aria-label="The Game Hour in numbers">
      <div className="g-wrap">
        {getSiteMetrics().map(({ id, value, label }) => (
          <p key={id}>
            <b>{value}</b> {label}
          </p>
        ))}
      </div>
    </section>
  )
}
