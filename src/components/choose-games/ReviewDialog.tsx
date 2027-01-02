import { useEffect, useRef } from 'react'
import Icon from '@/components/Icon/Icon'
import type { PublicInquiryGame } from '@/lib/ops/types'

type ReviewDialogProps = {
  open: boolean
  games: PublicInquiryGame[]
  sending: boolean
  error: string | null
  onRemove: (id: number) => void
  onClose: () => void
  onSend: () => void
}

/** Final check before the one and only submission. */
export function ReviewDialog({
  open,
  games,
  sending,
  error,
  onRemove,
  onClose,
  onSend,
}: ReviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = dialogRef.current
    if (!el) return
    if (open) {
      if (!el.open) el.showModal()
      return
    }
    if (el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className="modal modal-bottom sm:modal-middle"
      aria-labelledby="review-title"
      onCancel={(e) => {
        if (sending) e.preventDefault()
      }}
      onClose={onClose}
    >
      <div className="modal-box flex max-h-[90dvh] flex-col p-0">
        <div className="border-base-300 border-b px-5 py-4">
          <h2 id="review-title" className="text-3xl">
            Send your {games.length} {games.length === 1 ? 'game' : 'games'}?
          </h2>
          <p className="mt-3">
            You can send your choice once. After that the list is locked, so take a last
            look.
          </p>
        </div>

        <ul className="divide-base-200 flex-1 divide-y overflow-y-auto px-5">
          {games.map((game) => (
            <li
              key={game.id}
              className="flex min-h-14 items-center justify-between gap-3 py-2"
            >
              <span className="text-base-content font-semibold">{game.name}</span>
              <button
                type="button"
                className="btn btn-ghost btn-square size-11 min-h-0"
                aria-label={`Remove ${game.name}`}
                disabled={sending}
                onClick={() => onRemove(game.id)}
              >
                <Icon name="x" size="sm" />
              </button>
            </li>
          ))}
        </ul>

        {error ? (
          <div role="alert" className="alert alert-error mx-5 my-4">
            <span>{error}</span>
          </div>
        ) : null}

        <div className="border-base-300 flex flex-col-reverse gap-2 border-t p-4 sm:flex-row sm:justify-end sm:gap-3">
          <button
            type="button"
            className="g-btn g-btn-line"
            disabled={sending}
            onClick={onClose}
          >
            Keep choosing
          </button>
          <button
            type="button"
            className="g-btn"
            disabled={sending || games.length === 0}
            onClick={onSend}
          >
            {sending ? <span className="loading loading-spinner" /> : null}
            Send my games
          </button>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="submit" disabled={sending}>
          close
        </button>
      </form>
    </dialog>
  )
}
