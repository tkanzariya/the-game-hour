import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '@/components/Icon/Icon'
import { ConfirmDialog } from '@/components/ops/inventory/ConfirmDialog'
import { ROUTES } from '@/constants/routes'
import {
  deleteTeamMember,
  fetchTeam,
  setTeamMemberStatus,
  teamResumeUrl,
} from '@/lib/ops/api'
import { useOpsAuth } from '@/lib/ops/auth'
import { formatEventDate } from '@/lib/ops/format'
import { useOpsToast } from '@/lib/ops/toast'
import type { OpsTeamMember } from '@/lib/ops/types'
import { cn } from '@/utils/cn'

type Filter = 'all' | 'new' | 'active'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New registrations' },
  { value: 'active', label: 'Active' },
]

const registrationLink = () => `${window.location.origin}${ROUTES.coachRegistration}`

export default function OpsTeamPage() {
  const { csrf } = useOpsAuth()
  const { notify } = useOpsToast()
  const [team, setTeam] = useState<OpsTeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<number | null>(null)

  useEffect(() => {
    void fetchTeam().then((rows) => {
      setTeam(rows)
      setLoading(false)
    })
  }, [])

  const counts = useMemo(
    () => ({
      all: team.length,
      new: team.filter((member) => member.status === 'new').length,
      active: team.filter((member) => member.status !== 'new').length,
    }),
    [team],
  )

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return team.filter((member) => {
      if (filter === 'new' && member.status !== 'new') return false
      if (filter === 'active' && member.status === 'new') return false
      if (!needle) return true
      return `${member.name} ${member.phone ?? ''} ${member.email ?? ''} ${member.address ?? ''}`
        .toLowerCase()
        .includes(needle)
    })
  }, [team, filter, query])

  const selected = team.find((member) => member.id === openId) ?? null

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(registrationLink())
      notify('Registration link copied')
    } catch {
      notify(registrationLink())
    }
  }

  const shareText = `Want to host games with The Game Hour? Register as a coach here: `

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Team</h1>
          <p className="text-sm opacity-70">
            Coaches and facilitators. New registrations can be assigned to events once
            you mark them active.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn h-11 gap-2"
            onClick={() => void copyLink()}
          >
            <Icon name="clipboard-list" size="sm" />
            Copy Registration Link
          </button>
          <button
            type="button"
            className="btn h-11 gap-2"
            onClick={() =>
              window.open(
                `https://wa.me/?text=${encodeURIComponent(shareText + registrationLink())}`,
                '_blank',
                'noopener',
              )
            }
          >
            <Icon name="comments" size="sm" />
            Share on WhatsApp
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Show" className="join">
          {FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={filter === option.value}
              className={cn(
                'btn join-item h-11',
                filter === option.value ? 'btn-primary' : 'btn-outline border-base-300',
              )}
              onClick={() => setFilter(option.value)}
            >
              {option.label} ({counts[option.value]})
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Search the team"
          placeholder="Search name, phone or area"
          className="input h-11 w-full sm:w-72"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <span className="loading loading-spinner loading-lg" aria-label="Loading" />
        </div>
      ) : visible.length === 0 ? (
        <div role="status" className="alert">
          <span>
            {team.length === 0
              ? 'No one on the team yet. Share the registration link to get started.'
              : 'No one matches.'}
          </span>
        </div>
      ) : (
        <ul className="card card-border bg-base-100 divide-base-200 divide-y">
          {visible.map((member) => (
            <li key={member.id}>
              <button
                type="button"
                className="hover:bg-base-200/60 flex min-h-16 w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left"
                onClick={() => setOpenId(member.id)}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="text-primary font-semibold">{member.name}</span>
                  <span className="text-base-content/70 text-sm">
                    {[member.position, member.phone, member.email]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  {member.event_count ? (
                    <span className="badge badge-ghost">
                      {member.event_count}{' '}
                      {member.event_count === 1 ? 'event' : 'events'}
                    </span>
                  ) : null}
                  <span
                    className={cn(
                      'badge',
                      member.status === 'new' ? 'badge-warning' : 'badge-success',
                    )}
                  >
                    {member.status === 'new' ? 'New' : 'Active'}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected ? (
        <MemberDialog
          key={selected.id}
          member={selected}
          csrf={csrf}
          onClose={() => setOpenId(null)}
          onChanged={(next, message) => {
            setTeam(next)
            notify(message)
          }}
        />
      ) : null}
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex flex-col">
      <dt className="text-base-content/60 text-xs font-semibold tracking-wide uppercase">
        {label}
      </dt>
      <dd className="break-words">{value || '—'}</dd>
    </div>
  )
}

function MemberDialog({
  member,
  csrf,
  onClose,
  onChanged,
}: {
  member: OpsTeamMember
  csrf: string
  onClose: () => void
  onChanged: (team: OpsTeamMember[], message: string) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
  }, [])

  const isNew = member.status === 'new'
  const digits = (member.phone ?? '').replace(/\D+/g, '')
  const whatsapp = digits
    ? `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`
    : null

  const changeStatus = async () => {
    setBusy(true)
    setError(null)
    const result = await setTeamMemberStatus(member.id, isNew ? 'active' : 'new', csrf)
    setBusy(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    onChanged(
      result.team,
      isNew ? `${member.name} is now active` : `${member.name} moved to new`,
    )
  }

  return (
    <>
      <dialog
        ref={ref}
        className="modal modal-bottom sm:modal-middle"
        onClose={onClose}
      >
        <div className="modal-box flex max-w-2xl flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold">{member.name}</h2>
              <p className="text-base-content/70 text-sm">
                {member.position}
                {member.created_at
                  ? ` · Added ${formatEventDate(member.created_at.slice(0, 10))}`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost h-11"
              onClick={() => ref.current?.close()}
            >
              Close
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {digits ? (
              <a className="btn btn-sm h-10" href={`tel:${digits}`}>
                Call
              </a>
            ) : null}
            {whatsapp ? (
              <a
                className="btn btn-sm h-10"
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
            ) : null}
            {member.email ? (
              <a className="btn btn-sm h-10" href={`mailto:${member.email}`}>
                Email
              </a>
            ) : null}
            {member.has_resume ? (
              <a
                className="btn btn-sm h-10 gap-2"
                href={teamResumeUrl(member.id)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="download" size="sm" />
                Resume
              </a>
            ) : null}
          </div>

          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <Detail label="Phone" value={member.phone} />
            <Detail label="Email" value={member.email} />
            <Detail label="Address" value={member.address} />
            <Detail
              label="Date of birth"
              value={
                member.date_of_birth ? formatEventDate(member.date_of_birth) : null
              }
            />
            <Detail label="Education" value={member.qualification} />
            <Detail label="Employment" value={member.employment_status} />
            <Detail label="Company" value={member.previous_company} />
            <Detail label="Post" value={member.previous_post} />
            <Detail label="Has a vehicle" value={member.has_vehicle ? 'Yes' : 'No'} />
            <Detail
              label="Can travel to other cities"
              value={member.willing_to_travel ? 'Yes' : 'No'}
            />
            {member.referral ? (
              <Detail label="Referral" value={member.referral} />
            ) : null}
            <Detail
              label="Agreed to terms"
              value={
                member.terms_accepted_at
                  ? formatEventDate(member.terms_accepted_at.slice(0, 10))
                  : 'Not recorded'
              }
            />
          </dl>

          {error ? (
            <div role="alert" className="alert alert-error text-sm">
              <span>{error}</span>
            </div>
          ) : null}

          <div className="flex flex-wrap justify-between gap-2">
            <button
              type="button"
              className="btn btn-ghost text-error h-11 gap-2"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              <Icon name="trash" size="sm" />
              Delete
            </button>
            <button
              type="button"
              className={cn('btn h-11 min-w-36', isNew && 'btn-primary')}
              disabled={busy}
              onClick={() => void changeStatus()}
            >
              {busy ? <span className="loading loading-spinner loading-sm" /> : null}
              {isNew ? 'Mark as Active' : 'Move to New'}
            </button>
          </div>
        </div>
      </dialog>

      <ConfirmDialog
        key={confirmDelete ? 'open' : 'closed'}
        open={confirmDelete}
        title={`Delete ${member.name}?`}
        body={
          member.event_count
            ? `This also removes them from ${member.event_count} ${member.event_count === 1 ? 'event' : 'events'} and deletes their resume. It cannot be undone.`
            : 'Their details and resume are removed. This cannot be undone.'
        }
        confirmLabel="Delete"
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          const result = await deleteTeamMember(member.id, csrf)
          if (!result.ok) return result.error
          setConfirmDelete(false)
          ref.current?.close()
          onChanged(result.team, `${member.name} deleted`)
          return null
        }}
      />
    </>
  )
}
