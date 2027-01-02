import { createBrowserRouter, Navigate, redirect } from 'react-router-dom'
import { publicRoutes } from '@/public-routes'

/** A route that loads the admin file on first use. Visitors of the public site never download it. */
const ops = (page: keyof typeof import('@/layouts/ops-pages')) => ({
  lazy: async () => ({ Component: (await import('@/layouts/ops-pages'))[page] }),
})

function PageLoading() {
  return (
    <div className="grid min-h-svh place-items-center">
      <span className="loading loading-spinner loading-lg" aria-label="Loading" />
    </div>
  )
}

export const router = createBrowserRouter([
  {
    path: 'choose-games/:token',
    HydrateFallback: PageLoading,
    lazy: async () => ({
      Component: (await import('@/pages/ChooseGamesPage')).default,
    }),
  },
  {
    ...ops('OpsRoot'),
    HydrateFallback: PageLoading,
    children: [
      { path: 'admin/login', ...ops('OpsLoginPage') },
      {
        path: 'admin',
        ...ops('OpsLayout'),
        children: [
          { index: true, element: <Navigate to="/admin/dashboard" replace /> },
          { path: 'dashboard', ...ops('OpsDashboardPage') },
          { path: 'photos', ...ops('AdminPhotos') },
          { path: 'testimonials', ...ops('AdminTestimonials') },
          { path: 'statistics', ...ops('AdminStatistics') },
          { path: 'events', ...ops('OpsEventsPage') },
          { path: 'events/:id', ...ops('OpsEventDetailPage') },
          { path: 'events/:id/invoice', ...ops('OpsInvoicePage') },
          { path: 'calendar', ...ops('OpsCalendarPage') },
          { path: 'payments', ...ops('OpsPaymentsPage') },
          { path: 'finance', ...ops('OpsFinancePage') },
          { path: 'team', ...ops('OpsTeamPage') },
          { path: 'games', ...ops('OpsGamesPage') },
          { path: 'inventory', ...ops('OpsInventoryPage') },
          { path: 'inventory/:id', ...ops('OpsInventoryItemPage') },
          { path: 'inquiries', ...ops('OpsInquiriesPage') },
          { path: 'inquiries/new', ...ops('OpsInquiryFormPage') },
          { path: 'inquiries/:id', ...ops('OpsInquiryDetailPage') },
          { path: 'inquiries/:id/edit', ...ops('OpsInquiryFormPage') },
          { path: 'problems', ...ops('OpsProblemsPage') },
          { path: 'settings', ...ops('OpsSettingsPage') },
        ],
      },
    ],
  },
  {
    path: 'ops/*',
    loader: ({ request }) => {
      const url = new URL(request.url)
      const path = url.pathname.replace(/^\/ops(?=\/|$)/i, '/admin')
      return redirect(
        (path.replace(/\/$/, '') === '/admin' ? '/admin/dashboard' : path) + url.search,
      )
    },
  },
  ...publicRoutes,
])
