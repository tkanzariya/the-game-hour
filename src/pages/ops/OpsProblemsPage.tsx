import { useEffect, useMemo, useState } from 'react'
import { fetchProblems } from '@/lib/ops/api'
import type { OpsProblem } from '@/lib/ops/types'
import { cn } from '@/utils/cn'

type Group = 'all' | 'ours' | 'connection' | 'screenshot' | 'details'

const KINDS: Record<
  OpsProblem['kind'],
  { label: string; group: Exclude<Group, 'all'>; tone: 'error' | 'warning' | 'ghost' }
> = {
  database: { label: 'Database problem', group: 'ours', tone: 'error' },
  server: { label: 'Server problem', group: 'ours', tone: 'error' },
  payload: { label: 'Details did not arrive', group: 'ours', tone: 'error' },
  response: { label: 'Server error page', group: 'ours', tone: 'error' },
  network: { label: 'Connection dropped', group: 'connection', tone: 'warning' },
  timeout: { label: 'Upload timed out', group: 'connection', tone: 'warning' },
  too_large: { label: 'Screenshot too large', group: 'screenshot', tone: 'ghost' },
  upload: { label: 'Screenshot rejected', group: 'screenshot', tone: 'ghost' },
  validation: { label: 'Details rejected', group: 'details', tone: 'ghost' },
}

const GROUPS: { value: Group; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'ours', label: 'Our side' },
  { value: 'connection', label: 'Connection' },
  { value: 'screenshot', label: 'Screenshot' },
  { value: 'details', label: 'Details' },
]

function when(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function waLink(phone: string): string | null {
  const digits = phone.replace(/\D+/g, '')
  if (digits.length < 10) return null
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`
}

/** The technical details worth reading when a visitor reports a problem. */
function detailLines(problem: OpsProblem): [string, string][] {
  const context = problem.context ?? {}
  const lines: [string, string][] = []
  if (context.category)
    lines.push(['Event', `${context.category} on ${context.event_date || 'no date'}`])
  if (context.fields && Object.keys(context.fields).length > 0) {
    lines.push([
      'Fields',
      Object.entries(context.fields)
        .map(([key, text]) => `${key}: ${text}`)
        .join(' | '),
    ])
  }
  const shot = context.screenshot
  if (shot && (shot.name || shot.size)) {
    lines.push([
      'Screenshot',
      `${shot.name || 'unnamed'} · ${shot.type || 'unknown type'} · ${Math.round((shot.size ?? 0) / 1024)} KB`,
    ])
  } else if (context.screenshot_kb) {
    lines.push(['Screenshot', `${context.screenshot_kb} KB`])
  }
  if (context.http_status) lines.push(['HTTP status', String(context.http_status)])
  if (context.reply_start) lines.push(['Reply began with', context.reply_start])
  if (context.reported_by) lines.push(['Reported by', 'the visitor’s browser'])
  if (problem.agent) lines.push(['Phone or browser', problem.agent])
  return lines
}

export default function OpsProblemsPage() {
  const [problems, setProblems] = useState<OpsProblem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [group, setGroup] = useState<Group>('all')
  const [query, setQuery] = useState('')

  useEffect(() => {
    void fetchProblems().then((result) => {
      if (result.ok) setProblems(result.problems)
      else setError(result.error)
      setLoading(false)
    })
  }, [])

  const counts = useMemo(() => {
    const out: Record<Group, number> = {
      all: problems.length,
      ours: 0,
      connection: 0,
      screenshot: 0,
      details: 0,
    }
    problems.forEach((problem) => {
      const kind = KINDS[problem.kind]
      if (kind) out[kind.group] += 1
    })
    return out
  }, [problems])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return problems.filter((problem) => {
      if (group !== 'all' && KINDS[problem.kind]?.group !== group) return false
      if (!needle) return true
      const contact = problem.context?.contact
      return `${problem.ref} ${contact?.name ?? ''} ${contact?.phone ?? ''} ${contact?.email ?? ''} ${problem.message}`
        .toLowerCase()
        .includes(needle)
    })
  }, [problems, group, query])

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-heading text-2xl font-semibold">Form problems</h1>
        <p className="text-sm opacity-70">
          What went wrong for visitors on the booking form, newest first. The reference
          code is the one the visitor sees on screen, so search it when someone reports
          a problem.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Kind of problem" className="join flex-wrap">
          {GROUPS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={group === option.value}
              className={cn(
                'btn join-item h-11',
                group === option.value ? 'btn-primary' : 'btn-outline border-base-300',
              )}
              onClick={() => setGroup(option.value)}
            >
              {option.label} ({counts[option.value]})
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Search the problem log"
          placeholder="Search reference, name or phone"
          className="input h-11 w-full sm:w-72"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <span className="loading loading-spinner loading-lg" aria-label="Loading" />
        </div>
      ) : error ? (
        <div role="alert" className="alert alert-error">
          <span>{error}</span>
        </div>
      ) : visible.length === 0 ? (
        <div role="status" className="alert">
          <span>
            {problems.length === 0
              ? 'No problems logged. When a visitor’s booking fails, it appears here.'
              : 'Nothing matches these filters.'}
          </span>
        </div>
      ) : (
        <ul className="card card-border bg-base-100 divide-base-200 divide-y">
          {visible.map((problem) => {
            const kind = KINDS[problem.kind] ?? KINDS.server
            const contact = problem.context?.contact
            const phone = contact?.phone ?? ''
            const wa = waLink(phone)
            const lines = detailLines(problem)
            return (
              <li
                key={`${problem.ref}-${problem.at}`}
                className="flex flex-col gap-2 px-4 py-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold">{problem.ref}</span>
                  <span
                    className={cn(
                      'badge',
                      kind.tone === 'error' && 'badge-error',
                      kind.tone === 'warning' && 'badge-warning',
                      kind.tone === 'ghost' && 'badge-ghost',
                    )}
                  >
                    {kind.label}
                  </span>
                  <span className="text-base-content/60 text-sm">
                    {when(problem.at)}
                  </span>
                </div>
                <p className="text-sm break-words">{problem.message}</p>
                {contact && (contact.name || phone || contact.email) ? (
                  <p className="text-base-content/70 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-medium">{contact.name || 'No name'}</span>
                    {phone ? (
                      <a
                        className="link link-hover"
                        href={`tel:${phone.replace(/\D+/g, '')}`}
                      >
                        {phone}
                      </a>
                    ) : null}
                    {wa ? (
                      <a
                        className="link link-hover"
                        href={wa}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        WhatsApp
                      </a>
                    ) : null}
                    {contact.email ? (
                      <a
                        className="link link-hover break-all"
                        href={`mailto:${contact.email}`}
                      >
                        {contact.email}
                      </a>
                    ) : null}
                  </p>
                ) : null}
                {lines.length > 0 ? (
                  <details className="text-sm">
                    <summary className="cursor-pointer font-medium">Details</summary>
                    <dl className="mt-2 grid gap-1 sm:grid-cols-[10rem_1fr]">
                      {lines.map(([label, value]) => (
                        <div key={label} className="contents">
                          <dt className="text-base-content/60">{label}</dt>
                          <dd className="break-words">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
