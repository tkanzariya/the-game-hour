import type { ReactNode } from 'react'
import { SiteButton } from './SiteButton'
import { getBookingLabel, getDefaultBookingUrl } from '@/lib/content/booking'
import { getContactInfo } from '@/lib/content/company'
import { Photo } from './Photo'

type ClosingProps = {
  title: string
  /** Dashboard slot of the photo behind the words. */
  slot: string
  label?: string
  href?: string
  children?: ReactNode
}

/** Last section of every page: one line, one button, and WhatsApp for those who would rather talk. */
export function Closing({
  title,
  slot,
  label = getBookingLabel('bookYourEvent'),
  href = getDefaultBookingUrl(),
  children,
}: ClosingProps) {
  return (
    <section className={children ? 'g-close g-drop' : 'g-close'} data-scene="entry">
      <Photo slot={slot} alt="" sizes="100vw" />
      <div className="g-wrap">
        {children}
        <h2>{title}</h2>
        <div className="g-actions">
          <SiteButton href={href} arrow>
            {label}
          </SiteButton>
          <a
            className="g-link"
            href={getContactInfo().whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {getBookingLabel('whatsappUs')}
          </a>
        </div>
      </div>
    </section>
  )
}
