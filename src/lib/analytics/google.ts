import { isLiveSite } from './live'

/** Google Analytics 4 measurement ID (stream "The Game Hour", https://thegamehour.com). */
export const GA4_MEASUREMENT_ID = 'G-2K5X2YLP18'

let initialized = false

export function isGoogleAnalyticsEnabled(): boolean {
  return isLiveSite()
}

/**
 * Load gtag.js once. The config call sends the first page view; later route changes are picked
 * up by GA4's enhanced measurement (page changes based on browser history), so none are sent
 * here, which would count them twice. Only the public site mounts this, so admin pages are not tracked.
 */
export function initGoogleAnalytics(): void {
  if (!isGoogleAnalyticsEnabled()) return
  if (initialized) return
  if (typeof window === 'undefined') return
  initialized = true

  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() {
    // gtag.js reads the arguments object itself, so it is pushed as is.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments)
  }
  window.gtag('js', new Date())
  window.gtag('config', GA4_MEASUREMENT_ID)

  if (document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) return
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_MEASUREMENT_ID}`
  document.head.appendChild(script)
}

/** Results worth counting. Mark the ones that matter as key events in Google Analytics (Admin, Key events). */
export type SiteEvent =
  /** A booking was saved (GA4's own name for a new enquiry). */
  | 'generate_lead'
  | 'booking_start'
  | 'booking_details_done'
  | 'coach_registration'
  | 'whatsapp_click'
  | 'call_click'
  | 'email_click'

/** Never pass names, phone numbers, emails or anything else a visitor typed. */
export function trackEvent(name: SiteEvent, params: Record<string, string> = {}): void {
  if (typeof window === 'undefined') return
  window.gtag?.('event', name, params)
}

const CONTACT_LINKS: [RegExp, SiteEvent][] = [
  [/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i, 'whatsapp_click'],
  [/^tel:/i, 'call_click'],
  [/^mailto:/i, 'email_click'],
]

/** Count taps on any WhatsApp, phone or email link, wherever it is on the page. */
export function trackContactClick(event: MouseEvent): void {
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null
  const href = link?.getAttribute('href') ?? ''
  const match = CONTACT_LINKS.find(([pattern]) => pattern.test(href))
  if (match) trackEvent(match[1])
}
