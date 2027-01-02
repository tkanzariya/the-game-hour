import { Link } from 'react-router-dom'
import { Seo } from '@/components/Seo'
import { PageTop, SiteButton } from '@/components/site'
import { ROUTES } from '@/constants/routes'
import { getBookingLabel, getDefaultBookingUrl } from '@/lib/content/booking'
import { getContactInfo, getContactLocationDisplay } from '@/lib/content/company'
import { getSocialLinks } from '@/lib/content/social'
import { SITE } from '@/utils/constants'
import { buildSeo } from '@/utils/seo'
import { CONTACT_META } from '@/lib/seo/page-meta'

export default function ContactPage() {
  const contact = getContactInfo()

  const seo = buildSeo({
    ...CONTACT_META,
    canonical: `${SITE.url}/contact`,
  })

  return (
    <>
      <Seo {...seo} />
      <PageTop
        title="Let’s plan your event."
        sub="Tell us the date, the venue and how many are coming."
        text="Know all three already? The booking form takes a few minutes."
      >
        <SiteButton href={getDefaultBookingUrl()} arrow>
          {getBookingLabel('bookYourEvent')}
        </SiteButton>
      </PageTop>

      <section className="g-sec" aria-label="Ways to reach us">
        <div className="g-wrap g-reach">
          <a href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer">
            WhatsApp <b>Send a message</b>
          </a>
          <a href={`tel:${contact.phone}`}>
            Call <b>{contact.phoneDisplay}</b>
          </a>
          <a href={`mailto:${contact.email}`}>
            Email <b>{contact.email}</b>
          </a>
        </div>
      </section>

      <section className="g-sec g-mist">
        <div className="g-wrap g-cols">
          <div>
            <h2>Our office</h2>
            <address className="whitespace-pre-line not-italic">
              {getContactLocationDisplay()}
            </address>
          </div>
          <div>
            <h2>Where we play</h2>
            <p>
              At your venue. We travel to Ahmedabad, Gandhinagar, Vadodara, Surat,
              Rajkot, Anand and nearby, and bring the equipment with us.
            </p>
          </div>
          <div>
            <h2>Follow along</h2>
            <p className="g-actions">
              {getSocialLinks().map(({ id, label, url }) => (
                <a
                  className="g-link"
                  key={id}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {label}
                </a>
              ))}
            </p>
            <p className="mt-6">
              Want to host games with us?{' '}
              <Link className="g-link" to={ROUTES.coachRegistration}>
                Become a coach
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
