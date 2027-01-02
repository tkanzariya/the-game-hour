import Icon from '@/components/Icon/Icon'
import type { PublicInquiryGame } from '@/lib/ops/types'
import { cn } from '@/utils/cn'
import { GameFacts } from './GameFacts'

type ChooseGameCardProps = {
  game: PublicInquiryGame
  selected: boolean
  /** True when the limit is reached and this game is not one of the chosen. */
  blocked: boolean
  onToggle: (id: number) => void
  onOpenDetails: (id: number) => void
}

const SHOWN_TRAITS = 3

export function ChooseGameCard({
  game,
  selected,
  blocked,
  onToggle,
  onOpenDetails,
}: ChooseGameCardProps) {
  const toggle = () => {
    if (!blocked || selected) onToggle(game.id)
  }

  return (
    <article
      className={cn(
        'g-pick',
        selected && 'is-chosen',
        blocked && !selected && 'is-blocked',
      )}
      onClick={(e) => {
        // The whole card is a big tap target; links and buttons keep their own action.
        if ((e.target as HTMLElement).closest('a,button')) return
        toggle()
      }}
    >
      <h2>{game.name}</h2>
      <GameFacts game={game} />
      {game.description ? <p className="line-clamp-3">{game.description}</p> : null}
      {game.traits.length > 0 ? (
        <ul className="g-pick-traits" aria-label="Highlights">
          {game.traits.slice(0, SHOWN_TRAITS).map((trait) => (
            <li key={trait}>{trait}</li>
          ))}
        </ul>
      ) : null}

      <div className="g-pick-more">
        <button type="button" onClick={() => onOpenDetails(game.id)}>
          View details
          <span className="sr-only"> for {game.name}</span>
        </button>
        {game.video_url ? (
          <a href={game.video_url} target="_blank" rel="noopener noreferrer">
            Watch video
            <span className="sr-only"> for {game.name} (opens in a new tab)</span>
          </a>
        ) : null}
      </div>
      <button
        type="button"
        aria-pressed={selected}
        disabled={blocked && !selected}
        onClick={toggle}
        className={cn('g-btn', !selected && 'g-btn-line')}
      >
        {selected ? <Icon name="check" size="sm" /> : null}
        {selected ? 'Chosen' : 'Choose this game'}
        <span className="sr-only">: {game.name}</span>
      </button>
    </article>
  )
}
