import { useEffect, useRef } from 'react'
import { CONTACT } from '@/utils/constants'

export type BookingProblemInfo = {
  /** Changes with every failure, so the message scrolls into view each time. */
  id: number
  message: string
  ref?: string
  /** Not the visitor's doing: offer help from the team. */
  support: boolean
  whatsappHref?: string
}

/** Why the booking was not saved, in the visitor's words, with a way to reach us when it is our fault. */
export function BookingProblem({ problem }: { problem: BookingProblemInfo }) {
  const box = useRef<HTMLDivElement>(null)

  // The submit bar is pinned to the bottom of the screen; bring the message into the middle.
  useEffect(() => {
    const el = box.current
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.focus({ preventScroll: true })
  }, [problem.id])

  return (
    <div
      ref={box}
      tabIndex={-1}
      role="alert"
      className="bg-error text-error-content rounded-box flex scroll-mt-28 flex-col items-start gap-3 p-4 outline-none"
    >
      <p className="font-semibold leading-snug">{problem.message}</p>
      {problem.support ? (
        <>
          <p className="text-sm leading-relaxed">
            Your details are still filled in on this page. Please keep it open and keep
            your payment screenshot handy.
          </p>
          {problem.ref ? (
            <p className="text-sm">
              Reference <strong className="font-mono">{problem.ref}</strong>. Please
              quote it when you contact us.
            </p>
          ) : null}
          <div className="flex w-full flex-col gap-2 sm:flex-row">
            {problem.whatsappHref ? (
              <a
                className="btn btn-neutral h-11 sm:min-w-48"
                href={problem.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                Message us on WhatsApp
              </a>
            ) : null}
            <a
              className="btn btn-neutral h-11 sm:min-w-48"
              href={`tel:${CONTACT.phone}`}
            >
              Call {CONTACT.phoneDisplay}
            </a>
          </div>
        </>
      ) : null}
    </div>
  )
}
