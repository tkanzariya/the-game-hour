import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { KindTile } from '@/components/ops/KindTile'
import { EventsByMonthChart, MoneyByMonthChart } from '@/components/ops/OpsCharts'
import { fetchSummary } from '@/lib/ops/api'
import {
  formatEventDate,
  formatEventTime,
  formatMoney,
  formatMonthHeading,
} from '@/lib/ops/format'
import type { OpsSummary, OpsSummaryEvent, OpsSummaryPeriod } from '@/lib/ops/types'
import { ROUTES } from '@/constants/routes'

const PERIODS: { id: OpsSummaryPeriod; label: string }[] = [
  { id: 'all', label: 'All dates' },
  { id: 'year', label: 'This year' },
  { id: 'month', label: 'This month' },
]

export default function OpsDashboardPage() {
  const [period, setPeriod] = useState<OpsSummaryPeriod>('all')
  const [summary, setSummary] = useState<OpsSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void fetchSummary(period).then((result) => {
      if (cancelled) return
      setLoading(false)
      if (!result.ok) {
        setError(result.error)
        setSummary(null)
        return
      }
      setError(null)
      setSummary(result.summary)
    })
    return () => {
      cancelled = true
    }
  }, [period])

  const monthTitle = summary
    ? formatMonthHeading(`${summary.this_month.month}-01`)
    : 'This month'

  return (
    <div className="flex flex-col gap-6">
      <h1>Dashboard</h1>

      {error ? (
        <div role="alert" className="alert alert-error">
          <span>{error}</span>
        </div>
      ) : null}

      {loading && !summary ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="skeleton h-28" />
          <div className="skeleton h-28" />
          <div className="skeleton h-28" />
        </div>
      ) : null}

      {summary ? (
        <>
          <div className="ops-money tabular-nums">
            <dl>
              <p>{monthTitle}</p>
              <Money label="Revenue" value={formatMoney(summary.this_month.revenue)} />
              <Money
                label="Expenses"
                value={formatMoney(summary.this_month.expenses)}
              />
              <Money label="Profit" value={formatMoney(summary.this_month.profit)} />
            </dl>
            <dl>
              <p>
                All time
                <span className="block text-sm font-medium">
                  {summary.overall.events} events
                </span>
              </p>
              <Money label="Revenue" value={formatMoney(summary.overall.revenue)} />
              <Money label="Expenses" value={formatMoney(summary.overall.expenses)} />
              <Money label="Profit" value={formatMoney(summary.overall.profit)} />
            </dl>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <EventList
              title="Coming up"
              count={summary.upcoming_count}
              empty="No upcoming events."
              events={summary.upcoming}
            />
            <EventList
              title="Date over, still pending"
              count={summary.overdue_count}
              late
              empty="Every past event is marked done or cancelled."
              events={summary.overdue}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="card card-border bg-base-100">
              <div className="card-body">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="card-title text-base">Revenue vs expense</h2>
                    <p className="text-sm text-base-content/70">
                      Each month: money in vs money spent.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1 text-xs">
                      <span className="status status-primary" /> Revenue
                    </span>
                    <span className="flex items-center gap-1 text-xs">
                      <span className="status status-warning" /> Expense
                    </span>
                    <select
                      className="select select-sm w-36"
                      value={period}
                      aria-label="Graph dates"
                      onChange={(event) =>
                        setPeriod(event.target.value as OpsSummaryPeriod)
                      }
                    >
                      {PERIODS.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <MoneyByMonthChart rows={summary.by_month} />
              </div>
            </section>

            <section className="card card-border bg-base-100">
              <div className="card-body">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <h2 className="card-title text-base">Events by month</h2>
                    <p className="text-sm text-base-content/70">
                      How many events in each month.
                    </p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-3 text-xs">
                  <span className="flex items-center gap-1">
                    <span className="status status-success" /> Done
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="status status-info" /> Coming
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="status status-error" /> Date over, still pending
                  </span>
                </div>
                <EventsByMonthChart rows={summary.by_month} />
              </div>
            </section>
          </div>
        </>
      ) : null}
    </div>
  )
}

function Money({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function EventList({
  title,
  count,
  late = false,
  empty,
  events,
}: {
  title: string
  count: number
  late?: boolean
  empty: string
  events: OpsSummaryEvent[]
}) {
  return (
    <section className="card bg-base-100">
      <div className="card-body">
        <h2 className="card-title justify-between">
          {title}
          {count > 0 ? (
            <span
              className={`badge tabular-nums ${late ? 'badge-error' : 'badge-info'}`}
            >
              {count}
            </span>
          ) : null}
        </h2>
        {events.length === 0 ? (
          <p className="text-base-content/70 text-sm">{empty}</p>
        ) : (
          <ul className="ops-events">
            {events.map((event) => (
              <li key={String(event.id)}>
                <Link to={`${ROUTES.opsEvents}/${event.id}`}>
                  <KindTile category={event.event_category} />
                  <span className="min-w-0">
                    <b className="truncate">{event.display_name}</b>
                    <span className="text-base-content/70 block text-sm">
                      {formatEventDate(event.event_date)}
                      {event.event_time ? `, ${formatEventTime(event.event_time)}` : ''}
                      {event.venue_name ? `, ${event.venue_name}` : ''}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
