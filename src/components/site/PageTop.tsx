import type { ReactNode } from 'react'
import { Photo } from './Photo'

type PageTopProps = {
  title: string
  /** One short line in marigold under the title. */
  sub?: string
  text?: string
  /** Dashboard slot of a full-width photo behind the title. */
  slot?: string
  alt?: string
  /** Photo position when it is cropped. */
  focus?: string
  /** Shared with the tile that links here, so the tile grows into this photo. */
  transitionName?: string
  compact?: boolean
  children?: ReactNode
}

/** Top of every inner page. */
export function PageTop({
  title,
  sub,
  text,
  slot,
  alt = '',
  focus,
  transitionName,
  compact,
  children,
}: PageTopProps) {
  return (
    <header
      className={`g-top${slot ? ' g-top-photo' : ''}${compact ? ' g-top-form' : ''}`}
      data-nav-clear
    >
      {slot ? (
        <Photo
          slot={slot}
          alt={alt}
          sizes="100vw"
          loading="eager"
          fetchPriority="high"
          style={{ objectPosition: focus, viewTransitionName: transitionName }}
        />
      ) : null}
      <div className="g-wrap">
        <h1>{title}</h1>
        {sub ? <p className="g-top-sub">{sub}</p> : null}
        {text ? <p className="g-top-text">{text}</p> : null}
        {children ? <div className="g-actions">{children}</div> : null}
      </div>
    </header>
  )
}
