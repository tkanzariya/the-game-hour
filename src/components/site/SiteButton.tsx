import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/utils/cn'

type SiteButtonProps = {
  href: string
  children: ReactNode
  /** Outlined, for the second choice next to a filled button. */
  outline?: boolean
  arrow?: boolean
  className?: string
}

/** The public site's button. Opens other sites in a new tab. */
export function SiteButton({
  href,
  children,
  outline,
  arrow,
  className,
}: SiteButtonProps) {
  const classes = cn('g-btn', outline && 'g-btn-line', className)
  const label = (
    <>
      {children}
      {arrow ? (
        <svg
          width="20"
          height="12"
          viewBox="0 0 20 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          aria-hidden
        >
          <path d="M0 6h18M13 1l5 5-5 5" />
        </svg>
      ) : null}
    </>
  )
  return href.startsWith('http') ? (
    <a className={classes} href={href} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  ) : (
    <Link className={classes} to={href}>
      {label}
    </Link>
  )
}
