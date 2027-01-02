/**
 * Visits are counted on the real site only. A build opened on a developer's computer is also a
 * production build, and would otherwise show up in the numbers as a direct visit.
 */
export function isLiveSite(): boolean {
  return (
    import.meta.env.PROD &&
    typeof window !== 'undefined' &&
    /(^|\.)thegamehour\.com$/i.test(window.location.hostname)
  )
}
