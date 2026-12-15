import { useEffect } from 'react'

type ToastNoticeProps = {
  /** Changes with every new message, so the same text shown twice restarts the timer. */
  id: number
  message: string
  onClose: () => void
}

/**
 * A short notice pinned to the top right, just under the floating header.
 * It disappears by itself; the full message stays on the page.
 */
export function ToastNotice({ id, message, onClose }: ToastNoticeProps) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 8000)
    return () => window.clearTimeout(timer)
  }, [id, onClose])

  return (
    <div className="toast toast-end z-[60]" style={{ top: '6rem', bottom: 'auto' }}>
      <div
        role="alert"
        className="bg-error text-error-content rounded-box flex w-72 max-w-[calc(100vw-1.5rem)] items-start gap-2 p-3 shadow-lg"
      >
        <span className="min-w-0 flex-1 text-sm leading-snug">{message}</span>
        <button
          type="button"
          className="btn btn-ghost btn-xs"
          aria-label="Dismiss message"
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </div>
  )
}
