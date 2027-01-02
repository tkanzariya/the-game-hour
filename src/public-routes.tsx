import { Navigate, type RouteObject } from 'react-router-dom'
import MainLayout from '@/layouts/MainLayout'
import { ProductionRedirect } from '@/components/ProductionRedirect'
import { HOME_SECTIONS, ROUTES, bookingSearch } from '@/constants/routes'
import { LegacyServiceRedirect } from '@/components/LegacyServiceRedirect'
import HomePage from '@/pages/HomePage'
import AboutPage from '@/pages/AboutPage'
import ServiceDetailPage from '@/pages/ServiceDetailPage'
import GalleryPage from '@/pages/GalleryPage'
import BlogPage from '@/pages/BlogPage'
import BlogArticlePage from '@/pages/BlogArticlePage'
import ContactPage from '@/pages/ContactPage'
import BookingPage from '@/pages/BookingPage'
import CoachRegistrationPage from '@/pages/CoachRegistrationPage'
import PayPage from '@/pages/PayPage'
import GameLibraryPage from '@/pages/GameLibraryPage'
import NotFoundPage from '@/pages/NotFoundPage'
import DesignPreviewPage from '@/pages/DesignPreviewPage'
import NewUiPreviewPage from '@/pages/NewUiPreviewPage'
import CoralThemePreviewPage from '@/pages/CoralThemePreviewPage'

const isDev = import.meta.env.DEV

const experiencesRedirect = (
  <Navigate to={{ pathname: ROUTES.home, hash: HOME_SECTIONS.experiences }} replace />
)

const previewRoutes: RouteObject[] = isDev
  ? [
      {
        path: ROUTES.designPreview.slice(1),
        element: <DesignPreviewPage />,
      },
      {
        path: ROUTES.newUiPreview.slice(1),
        element: <NewUiPreviewPage />,
      },
      {
        path: ROUTES.themePreviewCoral.slice(1),
        element: <CoralThemePreviewPage />,
      },
    ]
  : [
      {
        path: ROUTES.designPreview.slice(1),
        element: <ProductionRedirect />,
      },
      {
        path: ROUTES.newUiPreview.slice(1),
        element: <ProductionRedirect />,
      },
      {
        path: ROUTES.themePreviewCoral.slice(1),
        element: <ProductionRedirect />,
      },
      {
        path: ROUTES.gameLibrary.slice(1),
        element: experiencesRedirect,
      },
    ]

/**
 * The public marketing site. Kept apart from the ops routes so the build-time
 * prerender (src/entry-server.tsx) can render these pages without loading ops code.
 */
export const publicRoutes: RouteObject[] = [
  {
    path: ROUTES.home,
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: ROUTES.about.slice(1), element: <AboutPage /> },
      { path: 'services', element: experiencesRedirect },
      { path: 'services/:slug', element: <ServiceDetailPage /> },
      { path: ROUTES.gallery.slice(1), element: <GalleryPage /> },
      { path: ROUTES.blog.slice(1), element: <BlogPage /> },
      { path: ROUTES.blogArticle.slice(1), element: <BlogArticlePage /> },
      { path: ROUTES.contact.slice(1), element: <ContactPage /> },
      { path: 'book', element: <BookingPage /> },
      { path: ROUTES.coachRegistration.slice(1), element: <CoachRegistrationPage /> },
      { path: ROUTES.pay.slice(1), element: <PayPage /> },
      {
        path: 'book/social',
        element: (
          <Navigate
            to={{ pathname: ROUTES.book, search: bookingSearch('social') }}
            replace
          />
        ),
      },
      {
        path: 'book/corporate',
        element: (
          <Navigate
            to={{ pathname: ROUTES.book, search: bookingSearch('corporate') }}
            replace
          />
        ),
      },
      ...(isDev
        ? [{ path: ROUTES.gameLibrary.slice(1), element: <GameLibraryPage /> }]
        : []),
      {
        path: 'corporate-events',
        element: <LegacyServiceRedirect legacyKey="corporate-events" />,
      },
      {
        path: 'birthday-events',
        element: <LegacyServiceRedirect legacyKey="birthday-events" />,
      },
      {
        path: 'school-events',
        element: <LegacyServiceRedirect legacyKey="school-events" />,
      },
      {
        path: 'traditional-games',
        element: <LegacyServiceRedirect legacyKey="traditional-games" />,
      },
      {
        path: 'wedding-events',
        element: <LegacyServiceRedirect legacyKey="wedding-events" />,
      },
      {
        path: 'social-gathering',
        element: <LegacyServiceRedirect legacyKey="social-gathering" />,
      },
      {
        path: 'game-festival',
        element: <LegacyServiceRedirect legacyKey="game-festival" />,
      },
      {
        path: 'bollywood',
        element: <LegacyServiceRedirect legacyKey="bollywood" />,
      },
      ...previewRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
