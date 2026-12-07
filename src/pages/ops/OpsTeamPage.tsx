import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '@/components/Icon/Icon'
import { ConfirmDialog } from '@/components/ops/inventory/ConfirmDialog'
import { CoachFormSheet } from '@/components/ops/team/CoachFormSheet'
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

type StatusFilter = 'all' | 'active' | 'inactive'
type VehicleFilter = 'any' | 'yes' | 'no'
type SortOrder = 'newest' | 'oldest' | 'name' | 'events'

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

/** Date added, newest first. The id settles equal or missing dates. */
const byNewest = (a: OpsTeamMember, b: OpsTeamMember) =>
  (b.created_at ?? '').localeCompare(a.created_at ?? '') || b.id - a.id

const SORTERS: Record<SortOrder, (a: OpsTeamMember, b: OpsTeamMember) => number> = {
  newest: byNewest,
  oldest: (a, b) => byNewest(b, a),
  name: (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
  events: (a, b) =>
    (b.attended_count ?? 0) - (a.attended_count ?? 0) || SORTERS.name(a, b),
}

const registrationLink = () => `${window.location.origin}${ROUTES.coachRegistration}`

/** Whole years since a yyyy-mm-dd date of birth, or null when there is none. */
function ageFrom(dob: string | null | undefined): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dob ?? '')
  if (!match) return null
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const today = new Date()
  const age = today.getFullYear() - year
  const beforeBirthday =
    today.getMonth() + 1 < month ||
    (today.getMonth() + 1 === month && today.getDate() < day)
  return beforeBirthday ? age - 1 : age
}

const eventsLabel = (count: number) => `${count} ${count === 1 ? 'event' : 'events'}`

type Editing = { key: number; member: OpsTeamMember | null } | null

export default function OpsTeamPage() {
  const { csrf } = useOpsAuth()
  const { notify } = useOpsToast()
  const [team, setTeam] = useState<OpsTeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<StatusFilter>('all')
  const [vehicle, setVehicle] = useState<VehicleFilter>('any')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortOrder>('newest')
  const [openId, setOpenId] = useState<number | null>(null)
  const [editing, setEditing] = useState<Editing>(null)

  useEffect(() => {
    void fetchTeam().then((rows) => {
      setTeam(rows)
      setLoading(false)
    })
  }, [])

  const counts = useMemo(
    () => ({
      all: team.length,
      active: team.filter((member) => member.status !== 'inactive').length,
      inactive: team.filter((member) => member.status === 'inactive').length,
    }),
    [team],
  )

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const matches = team.filter((member) => {
      if (status === 'active' && member.status === 'inactive') return false
      if (status === 'inactive' && member.status !== 'inactive') return false
      if (vehicle === 'yes' && !member.has_vehicle) return false
      if (vehicle === 'no' && member.has_vehicle) return false
      if (!needle) return true
      return `${member.name} ${member.phone ?? ''} ${member.email ?? ''} ${member.address ?? ''}`
        .toLowerCase()
        .includes(needle)
    })
    return matches.sort(SORTERS[sort])
  }, [team, status, vehicle, query, sort])

  const selected = team.find((member) => member.id === openId) ?? null

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(registrationLink())
      notify('Registration link copied')
    } catch {
      notify(registrationLink())
    }
  }

  const edit = (member: OpsTeamMember | null) =>
    setEditing((current) => ({ key: (current?.key ?? 0) + 1, member }))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Team</h1>
          <p className="text-sm opacity-70">
            Only active people are offered when you assign a team to an event.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary h-11 gap-2"
          onClick={() => edit(null)}
        >
          <Icon name="plus" size="sm" />
          Add Coach
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-sm h-10 gap-2"
          onClick={() => void copyLink()}
        >
          <Icon name="clipboard-list" size="sm" />
          Copy Registration Link
        </button>
        <button
          type="button"
          className="btn btn-sm h-10 gap-2"
          onClick={() =>
            window.open(
              `https://wa.me/?text=${encodeURIComponent(`Want to host games with The Game Hour? Register as a coach here: ${registrationLink()}`)}`,
              '_blank',
              'noopener',
            )
          }
        >
          <Icon name="comments" size="sm" />
          Share on WhatsApp
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Status" className="join">
          {STATUS_FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={status === option.value}
              className={cn(
                'btn join-item h-11',
                status === option.value ? 'btn-primary' : 'btn-outline border-base-300',
              )}
              onClick={() => setStatus(option.value)}
            >
              {option.label} ({counts[option.value]})
            </button>
          ))}
        </div>
        <select
          aria-label="Vehicle"
          className="select h-11 w-auto"
          value={vehicle}
          onChange={(e) => setVehicle(e.target.value as VehicleFilter)}
        >
          <option value="any">Vehicle: any</option>
          <option value="yes">Has a vehicle</option>
          <option value="no">No vehicle</option>
        </select>
        <select
          aria-label="Sort by"
          className="select h-11 w-auto"
          value={sort}
          onChange={(e) => setSort(e.target.value as SortOrder)}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name A to Z</option>
          <option value="events">Most events</option>
        </select>
        <input
          type="search"
          aria-label="Search the team"
          placeholder="Search name, phone or area"
          className="input h-11 w-full sm:w-64"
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
            {team.length === 0 ? 'No coaches yet.' : 'No one matches these filters.'}
          </span>
        </div>
      ) : (
        <>
          <p className="text-base-content/60 text-sm" role="status">
            Showing {visible.length} of {team.length}
          </p>
          <ul className="card card-border bg-base-100 divide-base-200 divide-y">
            {visible.map((member) => {
              const age = ageFrom(member.date_of_birth)
              return (
                <li key={member.id}>
                  <button
                    type="button"
                    className="hover:bg-base-200/60 flex min-h-16 w-full cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-3 text-left"
                    onClick={() => setOpenId(member.id)}
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="text-primary font-semibold">{member.name}</span>
                      <span className="text-base-content/70 text-sm break-all">
                        {[
                          age !== null ? `${age} yrs` : null,
                          member.phone,
                          member.email,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-2">
                      {member.has_vehicle ? (
                        <span className="badge badge-outline">Vehicle</span>
                      ) : null}
                      <span className="badge badge-ghost">
                        {eventsLabel(member.attended_count ?? 0)}
                      </span>
                      <span
                        className={cn(
                          'badge',
                          member.status === 'inactive'
                            ? 'badge-warning'
                            : 'badge-success',
                        )}
                      >
                        {member.status === 'inactive' ? 'Inactive' : 'Active'}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {selected && !editing ? (
        <MemberDialog
          key={selected.id}
          member={selected}
          csrf={csrf}
          onClose={() => setOpenId(null)}
          onEdit={() => edit(selected)}
          onChanged={(next, message) => {
            setTeam(next)
            notify(message)
          }}
        />
      ) : null}

      {editing ? (
        <CoachFormSheet
          key={editing.key}
          open
          member={editing.member}
          csrf={csrf}
          onClose={() => setEditing(null)}
          onSaved={(next) => {
            setTeam(next)
            notify(editing.member ? 'Coach updated' : 'Coach added')
            setEditing(null)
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
  onEdit,
  onChanged,
}: {
  member: OpsTeamMember
  csrf: string
  onClose: () => void
  onEdit: () => void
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

  const inactive = member.status === 'inactive'
  const age = ageFrom(member.date_of_birth)
  const digits = (member.phone ?? '').replace(/\D+/g, '')
  const whatsapp = digits
    ? `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`
    : null

  const toggleStatus = async () => {
    setBusy(true)
    setError(null)
    const result = await setTeamMemberStatus(
      member.id,
      inactive ? 'active' : 'inactive',
      csrf,
    )
    setBusy(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    onChanged(result.team, `${member.name} is now ${inactive ? 'active' : 'inactive'}`)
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
                {[
                  age !== null ? `${age} yrs` : null,
                  `${eventsLabel(member.attended_count ?? 0)} attended`,
                  (member.event_count ?? 0) > (member.attended_count ?? 0)
                    ? `${(member.event_count ?? 0) - (member.attended_count ?? 0)} upcoming or cancelled`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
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
            <Detail label="Referred by" value={member.referral} />
            <Detail
              label="Added"
              value={
                member.created_at
                  ? formatEventDate(member.created_at.slice(0, 10))
                  : null
              }
            />
          </dl>

          {error ? (
            <div role="alert" className="alert alert-error text-sm">
              <span>{error}</span>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              className="btn btn-ghost text-error h-11 gap-2"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              <Icon name="trash" size="sm" />
              Delete
            </button>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn h-11"
                disabled={busy}
                onClick={() => void toggleStatus()}
              >
                {busy ? <span className="loading loading-spinner loading-sm" /> : null}
                {inactive ? 'Mark Active' : 'Mark Inactive'}
              </button>
              <button
                type="button"
                className="btn btn-primary h-11 gap-2"
                onClick={onEdit}
              >
                <Icon name="pencil" size="sm" />
                Edit
              </button>
            </div>
          </div>
        </div>
        {/* A click on the dimmed area closes the popup. */}
        <form method="dialog" className="modal-backdrop">
          <button type="submit">close</button>
        </form>
      </dialog>

      <ConfirmDialog
        key={confirmDelete ? 'open' : 'closed'}
        open={confirmDelete}
        title={`Delete ${member.name}?`}
        body={
          member.event_count
            ? `This also removes them from ${eventsLabel(member.event_count)} and deletes their resume. It cannot be undone.`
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
