import { useCmsContent } from '@/components/CmsContent'
import { useCmsImages } from '@/components/CmsImages'

/**
 * Re-render when the dashboard's photos, numbers and testimonials arrive.
 * Call it in every public page, and in anything outside the page that shows a dashboard photo.
 */
export function useSiteData(): void {
  useCmsImages()
  useCmsContent()
}
