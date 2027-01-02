import { Link } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { useSiteData } from '@/hooks/useSiteData'
import { getBookingLabel } from '@/lib/content/booking'
import {
  getContactInfo,
  getContactLocationDisplay,
  getFooterContent,
  getSiteInfo,
} from '@/lib/content/company'
import { getSocialLinks } from '@/lib/content/social'
import {
  getFooterQuickLinks,
  getFooterServiceLinks,
  getFooterTagline,
} from '@/lib/navigation'
import { getLogoUrl } from '@/lib/assets'

export default function Footer() {
  useSiteData()
  const site = getSiteInfo()
  const contact = getContactInfo()
  const { columnHeadings } = getFooterContent()

  return (
    <footer className="g-foot">
      <div className="g-wrap">
        <div>
          <Link to={ROUTES.home}>
            <img
              src={getLogoUrl('dark')}
              alt={`${site.name}, home`}
              width={512}
              height={495}
              loading="lazy"
            />
          </Link>
          <p className="mt-6 max-w-xs">{getFooterTagline()}</p>
        </div>
        <div>
          <b>{columnHeadings.services}</b>
          <ul>
            {getFooterServiceLinks().map(({ label, to }) => (
              <li key={to}>
                <Link to={to}>{label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <b>{columnHeadings.quickLinks}</b>
          <ul>
            {getFooterQuickLinks().map(({ label, to }) => (
              <li key={to}>
                <Link to={to}>{label}</Link>
              </li>
            ))}
            {getSocialLinks().map(({ id, label, url }) => (
              <li key={id}>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <address>
          <b>{columnHeadings.contact}</b>
          <a href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer">
            {getBookingLabel('whatsapp')}
          </a>
          <br />
          <a href={`tel:${contact.phone}`}>{contact.phoneDisplay}</a>
          <br />
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
          <p className="mt-3 whitespace-pre-line">{getContactLocationDisplay()}</p>
        </address>
        <p className="g-foot-legal">
          &copy; {new Date().getFullYear()} {site.name}
        </p>
      </div>
    </footer>
  )
}
