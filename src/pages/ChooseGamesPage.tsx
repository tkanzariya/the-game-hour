import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { ChooseGameCard } from '@/components/choose-games/ChooseGameCard'
import { GameDetailDialog } from '@/components/choose-games/GameDetailDialog'
import { ReviewDialog } from '@/components/choose-games/ReviewDialog'
import Icon from '@/components/Icon/Icon'
import { Seo } from '@/components/Seo'
import { getLogoUrl } from '@/lib/assets'
import { getContactInfo } from '@/lib/content/company'
import { fetchPublicInquiry, submitPublicInquiry } from '@/lib/ops/api'
import { gameAgeGroupLabel } from '@/lib/ops/gameOptions'
import { eventTypesPhrase, formatCountdown } from '@/lib/ops/inquiry'
import { useMsLeft } from '@/lib/ops/useMsLeft'
import type { PublicInquiry } from '@/lib/ops/types'
import { buildSeo } from '@/utils/seo'
import { cn } from '@/utils/cn'

type Load =
  | { kind: 'loading' }
  | { kind: 'error'; message: string; code?: string }
  | { kind: 'ready'; inquiry: PublicInquiry }

export default function ChooseGamesPage() {
  const { token = '' } = useParams()
  const [state, setState] = useState<Load>({ kind: 'loading' })

  const apply = useCallback(
    (result: Awaited<ReturnType<typeof fetchPublicInquiry>>) => {
      setState(
        result.ok
          ? { kind: 'ready', inquiry: result.inquiry }
          : { kind: 'error', message: result.error, code: result.code },
      )
    },
    [],
  )

  const load = useCallback(async () => {
    apply(await fetchPublicInquiry(token))
  }, [apply, token])

  useEffect(() => {
    void fetchPublicInquiry(token).then(apply)
  }, [apply, token])

  const seo = buildSeo({
    title: 'Choose your games',
    description: 'Pick the games you would like at your event.',
    noIndex: true,
  })

  const inquiry = state.kind === 'ready' ? state.inquiry : null

  return (
    <div className="site">
      <Seo {...seo} />
      <header className="g-pick-head">
        <div className="g-wrap">
          <img src={getLogoUrl('dark')} alt="The Game Hour" width={512} height={495} />
          {inquiry && !['submitted', 'expired'].includes(inquiry.status) ? (
            <TimeLeft inquiry={inquiry} />
          ) : null}
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        {state.kind === 'loading' ? (
          <div
            className="g-wrap flex flex-col gap-5 py-12"
            role="status"
            aria-label="Loading your games"
          >
            <div className="skeleton h-16 w-2/3" />
            <div className="skeleton h-6 w-1/2" />
            <div className="g-picks mt-6">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="skeleton h-72" />
              ))}
            </div>
          </div>
        ) : state.kind === 'error' ? (
          <Message
            title={
              state.code === 'not_found'
                ? 'This link isn’t valid'
                : 'We couldn’t load your games'
            }
            body={
              state.code === 'not_found'
                ? 'Please check that you copied the whole link, or ask us to send it again.'
                : state.message
            }
            action={
              state.code === 'not_found' ? null : (
                <button type="button" className="g-btn" onClick={() => void load()}>
                  Try again
                </button>
              )
            }
          />
        ) : (
          <Ready inquiry={state.inquiry} token={token} onRefresh={load} />
        )}
      </main>
    </div>
  )
}

function Ready({
  inquiry,
  token,
  onRefresh,
}: {
  inquiry: PublicInquiry
  token: string
  onRefresh: () => Promise<void>
}) {
  const contact = getContactInfo()
  const first = inquiry.customer_name.trim().split(/\s+/)[0] || ''
  const left = useMsLeft(inquiry.expires_at, inquiry.server_time)

  const [chosen, setChosen] = useState<number[]>(inquiry.selected_ids)
  const [query, setQuery] = useState('')
  const [reviewing, setReviewing] = useState(false)
  const [detailId, setDetailId] = useState<number | null>(null)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  const games = inquiry.games
  const max = inquiry.max_games ?? null
  const atMax = max !== null && chosen.length >= max

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return games
    return games.filter((game) =>
      `${game.name} ${game.formation ?? ''} ${game.traits.join(' ')}`
        .toLowerCase()
        .includes(needle),
    )
  }, [games, query])

  const chosenGames = games.filter((game) => chosen.includes(game.id))

  const toggle = (id: number) => {
    setChosen((current) =>
      current.includes(id)
        ? current.filter((v) => v !== id)
        : atMax
          ? current
          : [...current, id],
    )
  }

  const send = async () => {
    setSending(true)
    setSendError(null)
    const result = await submitPublicInquiry(token, chosen)
    setSending(false)
    if (result.ok) {
      setReviewing(false)
      await onRefresh()
      window.scrollTo({ top: 0 })
      return
    }
    if (result.code === 'expired' || result.code === 'submitted') {
      setReviewing(false)
      await onRefresh()
      return
    }
    setSendError(result.error)
  }

  const contactActions = (
    <a
      href={contact.whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="g-btn"
    >
      Message us on WhatsApp
    </a>
  )

  if (inquiry.status === 'submitted') {
    return (
      <section className="g-pick-note">
        <div className="g-wrap">
          <h1>Thank you{first ? `, ${first}` : ''}!</h1>
          <p className="g-lead">
            We’ve received your games. Our team will be in touch soon to plan your
            event.
          </p>
          <h2>Your games</h2>
          <ul className="g-pick-list">
            {games
              .filter((game) => inquiry.selected_ids.includes(game.id))
              .map((game) => (
                <li key={game.id}>{game.name}</li>
              ))}
          </ul>
          <p>Need to change something? Message us and we’ll help.</p>
          {contactActions}
        </div>
      </section>
    )
  }

  if (inquiry.status === 'expired' || left <= 0) {
    return (
      <Message
        title="This link has expired"
        body={`The time to choose games on this link has passed. Message us and we’ll send you a fresh one.`}
        action={contactActions}
      />
    )
  }

  const details = [
    eventTypesPhrase(inquiry.event_types) || null,
    (inquiry.age_groups ?? []).length > 0
      ? `ages ${(inquiry.age_groups ?? []).map(gameAgeGroupLabel).join(', ')}`
      : null,
    inquiry.participants ? `${inquiry.participants} guests` : null,
  ].filter(Boolean)

  return (
    <>
      <div className="g-pick-top">
        <div className="g-wrap">
          <h1>{first ? `${first}, choose` : 'Choose'} your games</h1>
          <p className="g-lead">
            {details.length > 0 ? `Picked for your ${details.join(', ')}. ` : ''}
            Tap the ones you’d love to play.
            {max ? ` You can choose up to ${max}.` : ''}
          </p>
        </div>
      </div>

      <div className="g-wrap flex flex-1 flex-col gap-6 pt-8 pb-36">
        {games.length > 8 ? (
          <label className="input bg-base-100 h-12 w-full sm:max-w-sm">
            <Icon name="search" size="sm" className="text-base-content/50" />
            <input
              type="search"
              placeholder="Search games"
              aria-label="Search games"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        ) : null}

        {visible.length === 0 ? (
          <p className="text-base-content/70" role="status">
            No games match that search.
          </p>
        ) : (
          <ul className="g-picks">
            {visible.map((game) => (
              <li key={game.id}>
                <ChooseGameCard
                  game={game}
                  selected={chosen.includes(game.id)}
                  blocked={atMax}
                  onToggle={toggle}
                  onOpenDetails={setDetailId}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="g-pick-bar">
        <div className="g-wrap">
          <p aria-live="polite">
            <b>{chosen.length}</b> {chosen.length === 1 ? 'game' : 'games'} chosen
            {atMax ? (
              <span>That’s the most you can choose. Remove one to swap.</span>
            ) : max ? (
              <span>Up to {max}</span>
            ) : null}
          </p>
          <button
            type="button"
            className="g-btn"
            disabled={chosen.length === 0}
            onClick={() => {
              setSendError(null)
              setReviewing(true)
            }}
          >
            Review and send
          </button>
        </div>
      </div>

      <GameDetailDialog
        key={detailId ?? 'none'}
        game={games.find((game) => game.id === detailId) ?? null}
        selected={detailId !== null && chosen.includes(detailId)}
        blocked={atMax}
        onToggle={toggle}
        onClose={() => setDetailId(null)}
      />

      <ReviewDialog
        open={reviewing}
        games={chosenGames}
        sending={sending}
        error={sendError}
        onRemove={(id) => setChosen((current) => current.filter((v) => v !== id))}
        onClose={() => setReviewing(false)}
        onSend={() => void send()}
      />
    </>
  )
}

function TimeLeft({ inquiry }: { inquiry: PublicInquiry }) {
  const left = useMsLeft(inquiry.expires_at, inquiry.server_time)
  if (left <= 0) return null
  const urgent = left < 15 * 60000
  return <p className={cn(urgent && 'is-urgent')}>Open for {formatCountdown(left)}</p>
}

function Message({
  title,
  body,
  action,
}: {
  title: string
  body: string
  action: ReactNode
}) {
  return (
    <section className="g-pick-note">
      <div className="g-wrap">
        <h1>{title}</h1>
        <p className="g-lead">{body}</p>
        {action}
      </div>
    </section>
  )
}
