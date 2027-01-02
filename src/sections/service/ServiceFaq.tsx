import { Faq } from '@/components/site'
import type { Service } from '@/data/types'
import { getFaqsForService, getFaqsSection } from '@/lib/content/faqs'

export default function ServiceFaq({ service }: { service: Service }) {
  return <Faq {...getFaqsSection('service')} items={getFaqsForService(service.slug)} />
}
