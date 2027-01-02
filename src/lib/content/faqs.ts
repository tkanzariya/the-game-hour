import faqsJson from '@/data/content/faqs.json'
import { getBookingLinks } from '@/lib/content/booking'
import { getContactInfo } from '@/lib/content/company'
import type { FaqItem, FaqsContentData } from '@/data/types'

const faqsData = faqsJson as FaqsContentData

function resolveBookingFaqAnswer(): string {
  const contact = getContactInfo()
  const booking = getBookingLinks()
  const { responseTime } = faqsData.bookingFaq
  return `Use our online booking form at ${booking.urls.default}, email ${contact.email}, call ${contact.phoneDisplay}, or WhatsApp. ${responseTime}`
}

function resolveFaqItem(item: FaqsContentData['items'][number]): FaqItem {
  return {
    id: item.id,
    question: item.question,
    answer: item.answer ?? resolveBookingFaqAnswer(),
  }
}

export function getFaqsSection(page: 'home' | 'service') {
  return faqsData.sections[page]
}

export function getAllFaqs(): FaqItem[] {
  return faqsData.items.map(resolveFaqItem)
}

export function getHomeFaqs(): FaqItem[] {
  return faqsData.items.filter((item) => item.home).map(resolveFaqItem)
}

/** The service's own questions first, then the ones every event shares. */
export function getFaqsForService(slug: string): FaqItem[] {
  return faqsData.items
    .filter((item) => !item.services || item.services.includes(slug))
    .map(resolveFaqItem)
}
