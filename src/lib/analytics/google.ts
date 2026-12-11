/** Google Analytics 4 measurement ID (stream "The Game Hour", https://thegamehour.com). */
export const GA4_MEASUREMENT_ID = 'G-2K5X2YLP18'

let initialized = false

export function isGoogleAnalyticsEnabled(): boolean {
  return import.meta.env.PROD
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
