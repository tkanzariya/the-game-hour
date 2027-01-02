import { Faq } from '@/components/site'
import { getFaqsSection, getHomeFaqs } from '@/lib/content/faqs'

export default function HomeFaq() {
  return <Faq {...getFaqsSection('home')} items={getHomeFaqs()} />
}
