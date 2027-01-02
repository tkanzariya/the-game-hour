import { Link, useLocation } from 'react-router-dom'
import { ROUTES, isBookingPath } from '@/constants/routes'
import { getBookingLabel, getDefaultBookingUrl } from '@/lib/content/booking'
import { getContactInfo } from '@/lib/content/company'

/** Phones: book, WhatsApp or call from anywhere. Hidden on the form pages, where it would cover the form. */
export function BottomBar() {
  const { pathname } = useLocation()
  if (isBookingPath(pathname) || pathname === ROUTES.coachRegistration) return null

  const contact = getContactInfo()
  return (
    <div className="g-bar">
      <Link to={getDefaultBookingUrl()}>{getBookingLabel('bookYourEvent')}</Link>
      <a href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer">
        {getBookingLabel('whatsapp')}
      </a>
      <a href={`tel:${contact.phone}`}>Call</a>
    </div>
  )
}
