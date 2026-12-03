/**
 * Invoice look, taken from the website (src/styles/tokens.css): navy primary, violet accent,
 * Poppins for headings and numbers, Montserrat for text. Used by both the PDF and the on-screen preview.
 */
export const BRAND = {
  navy: '#032a5d',
  navyDark: '#021d40',
  violet: '#8b5cf6',
  violetDeep: '#6d28d9',
  violetSoft: '#f3eeff',
  light: '#f3f6fb',
  line: '#e8eef6',
  text: '#444444',
  muted: '#6b7280',
  stamp: '#d92d3a',
  white: '#ffffff',
} as const

export const FONT = {
  heading: 'Poppins',
  body: 'Montserrat',
} as const

/** A4 in points, the unit the PDF and the preview both use. */
export const PAGE = { width: 595.28, height: 841.89 } as const
