import { groupSizeShort } from '@/lib/ops/gameOptions'
import type { PublicInquiryGame } from '@/lib/ops/types'

/** Kind of game, length, group size and place, in one line. */
export function GameFacts({ game }: { game: PublicInquiryGame }) {
  const venue = [
    game.venue_indoor ? 'Indoor' : null,
    game.venue_outdoor ? 'Outdoor' : null,
  ]
    .filter(Boolean)
    .join(' or ')
  const facts = [
    game.formation,
    game.avg_duration_minutes ? `${game.avg_duration_minutes} mins` : null,
    game.group_size ? groupSizeShort(game.group_size) : null,
    venue,
  ].filter(Boolean)
  return facts.length > 0 ? <p className="g-pick-facts">{facts.join(', ')}</p> : null
}
