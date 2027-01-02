/**
 * Invoice look, taken from the website (src/styles/site.css): navy and marigold, straight edges, no
 * capitals or tints for decoration. Used by both the PDF and the on-screen preview.
 */
export const BRAND = {
  navy: '#14244a',
  navyDark: '#091022',
  gold: '#f6ae2d',
  light: '#f1f3f7',
  line: '#d5dae5',
  text: '#3b4661',
  muted: '#5c6780',
  onDark: '#c9d1e2',
  stamp: '#cf3a35',
  white: '#ffffff',
} as const

export const FONT = {
  heading: 'Poppins',
  body: 'Montserrat',
} as const

/** A4 in points, the unit the PDF and the preview both use. */
export const PAGE = { width: 595.28, height: 841.89 } as const
