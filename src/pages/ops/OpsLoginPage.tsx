import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Seo } from '@/components/Seo'
import { getPhoto } from '@/lib/photos'
import { useOpsAuth } from '@/lib/ops/auth'
import { ROUTES } from '@/constants/routes'
import { buildSeo } from '@/utils/seo'

function isLocalHost() {
  return ['localhost', '127.0.0.1'].includes(window.location.hostname)
}

export default function OpsLoginPage() {
  const { user, loading, login } = useOpsAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const seo = buildSeo({
    title: 'Operations sign in',
    description: 'Sign in to The Game Hour operations workspace.',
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

  const from = (location.state as { from?: string } | null)?.from
  const destination =
    from?.startsWith('/admin/') && !from.startsWith('/admin/login') ? from : ROUTES.ops
  if (user) return <Navigate to={destination} replace />

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    const message = await login(username, password)
    setSubmitting(false)
    if (message) {
      setError(message)
      return
    }
    navigate(destination, { replace: true })
  }

  return (
    <div className="ops-login">
      <Seo {...seo} />
      <div className="ops-login-photo">
        <img src={getPhoto('homepage-main').src} alt="" />
      </div>
      <main className="flex">
        <form onSubmit={onSubmit}>
          <div>
            <h1>Sign in</h1>
            <p className="mt-2">Events, money, team and website for The Game Hour.</p>
          </div>
          {error ? (
            <div role="alert" className="alert alert-error">
              <span>{error}</span>
            </div>
          ) : null}
          {isLocalHost() ? (
            <div role="alert" className="alert alert-info">
              <span>
                Local JSON mode. Run <kbd className="kbd kbd-sm">npm run local</kbd> (or
                keep <kbd className="kbd kbd-sm">cms:dev</kbd> plus Vite). Sign in with{' '}
                <kbd className="kbd kbd-sm">devadmin</kbd> /{' '}
                <kbd className="kbd kbd-sm">dev123</kbd>.
              </span>
            </div>
          ) : null}
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Email or username</legend>
            <input
              className="input w-full"
              type="text"
              name="username"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Password</legend>
            <input
              className="input w-full"
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </fieldset>
          <div>
            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block"
              disabled={submitting}
            >
              {submitting ? <span className="loading loading-spinner" /> : null}
              Sign in
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}
