import { useEffect, useRef } from 'react'
import Icon from '@/components/Icon/Icon'
import type { PublicInquiryGame } from '@/lib/ops/types'
import { cn } from '@/utils/cn'
import { GameFacts } from './GameFacts'

type GameDetailDialogProps = {
  game: PublicInquiryGame | null
  selected: boolean
  blocked: boolean
  onToggle: (id: number) => void
  onClose: () => void
}

/** Everything about one game: full description, all highlights, the video, and the choice. */
export function GameDetailDialog({
  game,
  selected,
  blocked,
  onToggle,
  onClose,
}: GameDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const open = game !== null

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
      aria-labelledby="game-detail-title"
      onClose={onClose}
    >
      <div className="modal-box flex max-h-[90dvh] flex-col p-0 sm:max-w-xl">
        {game ? (
          <>
            <div className="border-base-300 flex items-start justify-between gap-3 border-b px-5 py-4">
              <h2 id="game-detail-title" className="min-w-0 pt-1 text-3xl">
                {game.name}
              </h2>
              <form method="dialog">
                <button
                  type="submit"
                  className="btn btn-ghost btn-square size-11 min-h-0"
                  aria-label="Close"
                >
                  <Icon name="x" size="sm" />
                </button>
              </form>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <GameFacts game={game} />
              {game.description ? (
                <p className="mt-4 whitespace-pre-line">{game.description}</p>
              ) : null}

              {game.traits.length > 0 ? (
                <ul className="g-pick-traits mt-5" aria-label="Highlights">
                  {game.traits.map((trait) => (
                    <li key={trait}>{trait}</li>
                  ))}
                </ul>
              ) : null}

              {game.video_url ? (
                <a
                  href={game.video_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="g-link mt-6 mb-2 inline-block"
                >
                  Watch how it’s played
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : null}
            </div>

            <div className="border-base-300 border-t p-4">
              <button
                type="button"
                aria-pressed={selected}
                disabled={blocked && !selected}
                onClick={() => {
                  onToggle(game.id)
                  onClose()
                }}
                className={cn('g-btn w-full', selected && 'g-btn-line')}
              >
                {selected
                  ? 'Remove from my games'
                  : blocked
                    ? 'You’ve reached the limit'
                    : 'Choose this game'}
              </button>
            </div>
          </>
        ) : null}
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="submit">close</button>
      </form>
    </dialog>
  )
}
