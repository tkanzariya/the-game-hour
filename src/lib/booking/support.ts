import { CONTACT } from '@/utils/constants'
import type { BookingDetails } from './types'

/** A WhatsApp message to the team, filled in with what they need to book it by hand. */
export function supportWhatsAppUrl(
  details: BookingDetails,
  problem: { ref?: string; message: string },
): string {
  const lines = [
    'Hi The Game Hour, my booking did not go through on the website.',
    problem.ref ? `Reference: ${problem.ref}` : null,
    details.contact_name ? `Name: ${details.contact_name}` : null,
    details.phone ? `Phone: ${details.phone}` : null,
    `Event: ${details.event_category === 'corporate' ? 'Corporate' : 'Social'}${
      details.event_date ? ` on ${details.event_date}` : ''
    }${details.event_time ? ` at ${details.event_time}` : ''}`,
    `Problem: ${problem.message}`,
    'I have my payment screenshot ready.',
  ].filter(Boolean)
  return `${CONTACT.whatsappUrl}?text=${encodeURIComponent(lines.join('\n'))}`
}
