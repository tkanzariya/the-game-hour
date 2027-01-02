import { useId } from 'react'
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import Icon from '@/components/Icon/Icon'
import { Seo } from '@/components/Seo'
import { getLogoUrl } from '@/lib/assets'
import { getSiteInfo } from '@/lib/content/company'
import { useOpsAuth } from '@/lib/ops/auth'
import { ROUTES } from '@/constants/routes'
import { buildSeo } from '@/utils/seo'

type NavItem = { to: string; label: string; end: boolean; icon: string }

const dashboard: NavItem = {
  to: ROUTES.ops,
  label: 'Dashboard',
  end: true,
  icon: 'chart',
}

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: 'Events',
    items: [
      { to: ROUTES.opsEvents, label: 'Events', end: false, icon: 'list-check' },
      { to: ROUTES.opsCalendar, label: 'Calendar', end: true, icon: 'calendar-check' },
      { to: ROUTES.opsInquiries, label: 'Inquiries', end: false, icon: 'comments' },
    ],
  },
  {
    label: 'Finances',
    items: [
      { to: ROUTES.opsPayments, label: 'Payments', end: true, icon: 'handshake' },
      { to: ROUTES.opsFinance, label: 'Finance', end: true, icon: 'chart-bar' },
    ],
  },
  {
    label: 'Resources',
    items: [
      { to: ROUTES.opsTeam, label: 'Team', end: true, icon: 'users' },
      { to: ROUTES.opsGames, label: 'Games', end: true, icon: 'puzzle-piece' },
      { to: ROUTES.opsInventory, label: 'Inventory', end: false, icon: 'box-open' },
    ],
  },
  {
    label: 'Website & settings',
    items: [
      { to: ROUTES.adminPhotos, label: 'Photos', end: true, icon: 'camera' },
      {
        to: ROUTES.adminTestimonials,
        label: 'Testimonials',
        end: true,
        icon: 'comments',
      },
      { to: ROUTES.adminStatistics, label: 'Statistics', end: true, icon: 'chart' },
      { to: ROUTES.opsProblems, label: 'Form problems', end: true, icon: 'flag' },
      { to: ROUTES.opsSettings, label: 'Settings', end: true, icon: 'cogs' },
    ],
  },
]

const navItems = [dashboard, ...navGroups.flatMap((group) => group.items)]

function matchesPage(item: NavItem, pathname: string) {
  return pathname === item.to || (!item.end && pathname.startsWith(item.to + '/'))
}

function pageTitle(pathname: string): string {
  if (pathname.startsWith(`${ROUTES.opsEvents}/`)) return 'Event'
  const hit = navItems.find((item) => matchesPage(item, pathname))
  return hit?.label ?? 'Operations'
}

export default function OpsLayout() {
  const { user, loading, logout } = useOpsAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const drawerId = useId().replace(/:/g, '')
  const inputId = `ops-drawer-${drawerId}`

  const seo = buildSeo({
    title: pageTitle(location.pathname),
    description: 'The Game Hour operations workspace.',
    noIndex: true,
  })

  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-base-200">
        <Seo {...seo} />
        <span className="loading loading-spinner loading-lg" aria-label="Loading" />
      </div>
    )
  }

  if (!user) {
    return (
      <Navigate
        to={ROUTES.opsLogin}
        replace
        state={{ from: location.pathname + location.search + location.hash }}
      />
    )
  }

  const onLogout = async () => {
    await logout()
    navigate(ROUTES.opsLogin)
  }

  if (user.role !== 'admin') {
    return (
      <div className="min-h-svh">
        <Seo {...seo} />
        <header className="ops-bar lg:flex!">
          <OpsLogo />
          <button type="button" className="font-bold" onClick={onLogout}>
            Log out
          </button>
        </header>
        <main className="mx-auto max-w-lg px-4 py-16">
          <div className="card bg-base-100">
            <div className="card-body">
              <h1>Coach workspace coming soon</h1>
              <p>
                You are signed in as a coach. Event tools are limited to admins for now.
                We will add your event list in a later phase.
              </p>
            </div>
          </div>
        </main>
      </div>
    )
  }

  const closeDrawer = () => {
    const input = document.getElementById(inputId) as HTMLInputElement | null
    if (input) input.checked = false
  }

  return (
    <div className="drawer lg:drawer-open">
      <Seo {...seo} />
      <input
        id={inputId}
        type="checkbox"
        className="drawer-toggle"
        aria-label="Show the menu"
      />
      <div className="drawer-content flex min-h-svh min-w-0 flex-col">
        <header className="ops-bar">
          <Link to={ROUTES.ops}>
            <OpsLogo />
          </Link>
          <label htmlFor={inputId}>Menu</label>
        </header>
        <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
      <div className="drawer-side z-40">
        <label htmlFor={inputId} aria-label="Close menu" className="drawer-overlay" />
        <aside className="ops-side">
          <Link to={ROUTES.ops} className="ops-side-top" onClick={closeDrawer}>
            <OpsLogo />
            The Game Hour
          </Link>
          <nav aria-label="Admin navigation">
            <SidebarLink item={dashboard} onClick={closeDrawer} />
            {navGroups.map((group) => (
              <div key={group.label}>
                <p>{group.label}</p>
                {group.items.map((item) => (
                  <SidebarLink key={item.to} item={item} onClick={closeDrawer} />
                ))}
              </div>
            ))}
          </nav>
          <div className="ops-side-foot">
            <span className="truncate">{accountLabel(user.name, user.email)}</span>
            <button type="button" onClick={onLogout}>
              Log out
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}

function SidebarLink({ item, onClick }: { item: NavItem; onClick: () => void }) {
  return (
    <NavLink to={item.to} end={item.end} onClick={onClick}>
      <Icon name={item.icon} size="sm" />
      {item.label}
    </NavLink>
  )
}

function OpsLogo() {
  return (
    <img src={getLogoUrl('dark')} alt={getSiteInfo().name} width={512} height={495} />
  )
}

/** The office account is named after the business: its email says more. */
function accountLabel(name: string, email: string) {
  const isOffice = name.trim().toLowerCase() === getSiteInfo().name.trim().toLowerCase()
  return isOffice ? email : name
}
