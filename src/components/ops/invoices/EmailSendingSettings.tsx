import { useEffect, useState } from 'react'
import { TextField } from '@/components/booking'
import { loadMailSettings, saveMailSettings, sendTestEmail } from '@/lib/ops/api'
import { useOpsAuth } from '@/lib/ops/auth'
import { useOpsToast } from '@/lib/ops/toast'
import type { InvoiceMailErrors, InvoiceMailSettings } from '@/lib/ops/types'

/** Who invoices are emailed from, the mail service key, and a test that shows exactly what goes wrong. */
export function EmailSendingSettings() {
  const [state, setState] = useState<
    | { status: 'loading' }
    | { status: 'error'; error: string }
    | { status: 'ready'; mail: InvoiceMailSettings }
  >({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    void loadMailSettings().then((result) => {
      if (cancelled) return
      setState(
        result.ok
          ? { status: 'ready', mail: result.mail }
          : { status: 'error', error: result.error },
      )
    })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className="card card-border bg-base-100">
      <div className="card-body gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="card-title">Email sending</h2>
          {state.status === 'ready' ? (
            <span
              className={`badge ${state.mail.ready ? 'badge-success' : 'badge-warning'}`}
            >
              {state.mail.ready ? 'Key added' : 'Not set up'}
            </span>
          ) : null}
        </div>
        {state.status === 'loading' ? (
          <div className="flex justify-center py-6" role="status">
            <span className="loading loading-spinner loading-md" aria-label="Loading" />
          </div>
        ) : state.status === 'error' ? (
          <div role="alert" className="alert alert-error">
            <span>{state.error}</span>
          </div>
        ) : (
          <MailForm
            initial={state.mail}
            onSaved={(mail) => setState({ status: 'ready', mail })}
          />
        )}
      </div>
    </section>
  )
}

function MailForm({
  initial,
  onSaved,
}: {
  initial: InvoiceMailSettings
  onSaved: (mail: InvoiceMailSettings) => void
}) {
  const { csrf } = useOpsAuth()
  const { notify } = useOpsToast()
  const [from, setFrom] = useState(initial.from_email)
  const [key, setKey] = useState('')
  const [errors, setErrors] = useState<InvoiceMailErrors>({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [testTo, setTestTo] = useState('')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(
    null,
  )

  const dirty = from !== initial.from_email || key.trim() !== ''

  const save = async (removeKey = false) => {
    setSaving(true)
    setFormError(null)
    setTestResult(null)
    const result = await saveMailSettings(
      removeKey
        ? { from_email: from, remove_key: true }
        : { from_email: from, resend_api_key: key.trim() },
      csrf,
    )
    setSaving(false)
    if (!result.ok) {
      setErrors(result.fieldErrors ?? {})
      setFormError(result.error)
      return
    }
    setErrors({})
    setKey('')
    setFrom(result.mail.from_email)
    onSaved(result.mail)
    notify(removeKey ? 'Key removed' : 'Email settings saved')
  }

  const test = async () => {
    setTesting(true)
    setTestResult(null)
    const result = await sendTestEmail(testTo.trim(), csrf)
    setTesting(false)
    setTestResult(
      result.ok
        ? { ok: true, text: result.message }
        : { ok: false, text: result.error },
    )
  }

  const keyHint =
    initial.key_source === 'config'
      ? `A key ending ${initial.key_hint} is set in cms/config.php on the server. That one is used.`
      : initial.key_source === 'settings'
        ? `A key ending ${initial.key_hint} is saved. Leave empty to keep it.`
        : 'No key yet. In Resend open API Keys, create one with sending access and paste it here.'

  return (
    <div className="flex flex-col gap-6">
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        {formError ? (
          <div role="alert" className="alert alert-error">
            <span>{formError}</span>
          </div>
        ) : null}
        <TextField
          id="mail-from"
          label="Send Invoices From"
          required
          type="email"
          autoComplete="off"
          hint="Its domain must show Verified under Domains in Resend. Replies come back to this address."
          value={from}
          error={errors.from_email}
          onChange={(e) => setFrom(e.target.value)}
        />
        <TextField
          id="mail-key"
          label="Resend API Key"
          type="password"
          autoComplete="new-password"
          placeholder="re_..."
          hint={keyHint}
          value={key}
          error={errors.resend_api_key}
          disabled={initial.key_source === 'config'}
          onChange={(e) => setKey(e.target.value)}
        />
        <div className="flex flex-wrap justify-end gap-2">
          {initial.key_source === 'settings' ? (
            <button
              type="button"
              className="btn btn-ghost text-error h-11"
              disabled={saving}
              onClick={() => void save(true)}
            >
              Remove Key
            </button>
          ) : null}
          <button
            type="submit"
            className="btn btn-primary h-11 min-w-36"
            disabled={saving || !dirty}
          >
            {saving ? <span className="loading loading-spinner loading-sm" /> : null}
            Save
          </button>
        </div>
      </form>

      <form
        noValidate
        className="border-base-300 flex flex-col gap-3 border-t pt-5"
        onSubmit={(e) => {
          e.preventDefault()
          void test()
        }}
      >
        <TextField
          id="mail-test-to"
          label="Send a Test Email To"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          hint={
            dirty
              ? 'Save your changes first, then test.'
              : 'If it fails, the exact reason is shown here.'
          }
          value={testTo}
          error={errors.to}
          onChange={(e) => setTestTo(e.target.value)}
        />
        <button
          type="submit"
          className="btn h-11 w-fit"
          disabled={testing || dirty || !testTo.trim()}
        >
          {testing ? <span className="loading loading-spinner loading-sm" /> : null}
          Send Test Email
        </button>
        {testResult ? (
          <div
            role={testResult.ok ? 'status' : 'alert'}
            className={`alert text-sm ${testResult.ok ? 'alert-success' : 'alert-error'}`}
          >
            <span>{testResult.text}</span>
          </div>
        ) : null}
      </form>
    </div>
  )
}
