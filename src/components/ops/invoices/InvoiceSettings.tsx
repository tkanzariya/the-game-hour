import { useEffect, useRef, useState } from 'react'
import { TextAreaField, TextField } from '@/components/booking'
import {
  fetchInvoiceSignature,
  loadInvoiceProfile,
  removeInvoiceSignature,
  saveInvoiceProfile,
  uploadInvoiceSignature,
} from '@/lib/ops/api'
import { useOpsAuth } from '@/lib/ops/auth'
import { useOpsToast } from '@/lib/ops/toast'
import type { InvoiceProfile, InvoiceProfileErrors } from '@/lib/ops/types'

type Loaded = { profile: InvoiceProfile; signature: string | null }

/** Company, payment and signature details that appear on every invoice. */
export function InvoiceSettings() {
  const [state, setState] = useState<
    | { status: 'loading' }
    | { status: 'error'; error: string }
    | ({ status: 'ready' } & Loaded)
  >({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const result = await loadInvoiceProfile()
      if (cancelled) return
      if (!result.ok) {
        setState({ status: 'error', error: result.error })
        return
      }
      const signature = result.hasSignature ? await fetchInvoiceSignature() : null
      if (cancelled) return
      setState({ status: 'ready', profile: result.profile, signature })
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className="card card-border bg-base-100">
      <div className="card-body gap-5">
        <div>
          <h2 className="card-title">Invoice details</h2>
          <p className="text-sm opacity-70">
            Shown on every invoice. Saved on the server, not in the website code.
          </p>
        </div>
        {state.status === 'loading' ? (
          <div className="flex justify-center py-8" role="status">
            <span className="loading loading-spinner loading-md" aria-label="Loading" />
          </div>
        ) : state.status === 'error' ? (
          <div role="alert" className="alert alert-error">
            <span>{state.error}</span>
          </div>
        ) : (
          <InvoiceSettingsForm
            initial={state.profile}
            initialSignature={state.signature}
          />
        )}
      </div>
    </section>
  )
}

function InvoiceSettingsForm({
  initial,
  initialSignature,
}: {
  initial: InvoiceProfile
  initialSignature: string | null
}) {
  const { csrf } = useOpsAuth()
  const { notify } = useOpsToast()
  const [form, setForm] = useState<InvoiceProfile>(initial)
  const [saved, setSaved] = useState(JSON.stringify(initial))
  const [errors, setErrors] = useState<InvoiceProfileErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [signature, setSignature] = useState<string | null>(initialSignature)
  const [signatureBusy, setSignatureBusy] = useState(false)
  const [signatureError, setSignatureError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const dirty = JSON.stringify(form) !== saved

  const patch = <K extends keyof InvoiceProfile>(key: K, value: InvoiceProfile[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      if (!current[key]) return current
      const rest = { ...current }
      delete rest[key]
      return rest
    })
  }

  const save = async () => {
    setSaving(true)
    setFormError(null)
    const result = await saveInvoiceProfile(form, csrf)
    setSaving(false)
    if (!result.ok) {
      setErrors(result.fieldErrors ?? {})
      setFormError(result.error)
      return
    }
    setErrors({})
    setForm(result.profile)
    setSaved(JSON.stringify(result.profile))
    notify('Invoice details saved')
  }

  const upload = async (file: File | undefined) => {
    if (!file) return
    setSignatureBusy(true)
    setSignatureError(null)
    const result = await uploadInvoiceSignature(file, csrf)
    if (!result.ok) {
      setSignatureError(result.error)
      setSignatureBusy(false)
      return
    }
    setSignature(await fetchInvoiceSignature())
    setSignatureBusy(false)
    notify('Signature saved')
  }

  const remove = async () => {
    setSignatureBusy(true)
    setSignatureError(null)
    const result = await removeInvoiceSignature(csrf)
    setSignatureBusy(false)
    if (!result.ok) {
      setSignatureError(result.error)
      return
    }
    setSignature(null)
    notify('Signature removed')
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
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

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-1 text-sm font-semibold">Company</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="invp-name"
            label="Company Name"
            required
            value={form.company_name}
            error={errors.company_name}
            onChange={(e) => patch('company_name', e.target.value)}
          />
          <TextField
            id="invp-gstin"
            label="GSTIN"
            autoComplete="off"
            maxLength={15}
            placeholder="24ABCDE1234F1ZX"
            value={form.gstin}
            error={errors.gstin}
            onChange={(e) => patch('gstin', e.target.value.toUpperCase())}
          />
          <TextField
            id="invp-email"
            label="Email"
            type="email"
            value={form.email}
            error={errors.email}
            onChange={(e) => patch('email', e.target.value)}
          />
          <TextField
            id="invp-phone"
            label="Phone"
            type="tel"
            value={form.phone}
            error={errors.phone}
            onChange={(e) => patch('phone', e.target.value)}
          />
          <TextField
            id="invp-website"
            label="Website"
            value={form.website}
            error={errors.website}
            onChange={(e) => patch('website', e.target.value)}
          />
          <TextField
            id="invp-signatory"
            label="Signatory Name"
            hint="Printed under the signature."
            value={form.signatory}
            error={errors.signatory}
            onChange={(e) => patch('signatory', e.target.value)}
          />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-1 text-sm font-semibold">Payment</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="invp-upi"
            label="UPI ID"
            autoComplete="off"
            placeholder="name@bank"
            hint="Used for the QR code. The amount due is filled in automatically."
            value={form.upi_id}
            error={errors.upi_id}
            onChange={(e) => patch('upi_id', e.target.value)}
          />
          <TextField
            id="invp-upi-name"
            label="Name on UPI"
            value={form.upi_name}
            error={errors.upi_name}
            onChange={(e) => patch('upi_name', e.target.value)}
          />
          <TextField
            id="invp-bank"
            label="Bank"
            value={form.bank_name}
            error={errors.bank_name}
            onChange={(e) => patch('bank_name', e.target.value)}
          />
          <TextField
            id="invp-account-name"
            label="Account Holder Name"
            value={form.bank_account_name}
            error={errors.bank_account_name}
            onChange={(e) => patch('bank_account_name', e.target.value)}
          />
          <TextField
            id="invp-account"
            label="Account Number"
            inputMode="numeric"
            autoComplete="off"
            value={form.bank_account_number}
            error={errors.bank_account_number}
            onChange={(e) => patch('bank_account_number', e.target.value)}
          />
          <TextField
            id="invp-ifsc"
            label="IFSC"
            autoComplete="off"
            maxLength={11}
            value={form.bank_ifsc}
            error={errors.bank_ifsc}
            onChange={(e) => patch('bank_ifsc', e.target.value.toUpperCase())}
          />
        </div>
      </fieldset>

      <TextAreaField
        id="invp-terms"
        label="Terms and Conditions"
        rows={6}
        maxLength={2000}
        value={form.terms}
        error={errors.terms}
        onChange={(e) => patch('terms', e.target.value)}
      />
      <p className="text-base-content/70 -mt-3 text-sm">
        One term per line. They are numbered on the invoice.
      </p>

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">Signature</h3>
        {signature ? (
          <img
            src={signature}
            alt="Your signature"
            className="border-base-300 rounded-box h-24 w-auto max-w-xs border bg-white p-2 object-contain"
          />
        ) : (
          <p className="text-base-content/70 text-sm">No signature uploaded yet.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              void upload(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <button
            type="button"
            className="btn h-11"
            disabled={signatureBusy}
            onClick={() => fileRef.current?.click()}
          >
            {signatureBusy ? (
              <span className="loading loading-spinner loading-sm" />
            ) : null}
            {signature ? 'Replace Signature' : 'Upload Signature'}
          </button>
          {signature ? (
            <button
              type="button"
              className="btn btn-ghost text-error h-11"
              disabled={signatureBusy}
              onClick={() => void remove()}
            >
              Remove
            </button>
          ) : null}
        </div>
        <p className="text-base-content/60 text-xs">
          PNG or JPG up to 1 MB. A transparent PNG looks best. Kept private on the
          server.
        </p>
        {signatureError ? (
          <p role="alert" className="text-error text-sm">
            {signatureError}
          </p>
        ) : null}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="btn btn-primary h-11 min-w-36"
          disabled={saving || !dirty}
        >
          {saving ? <span className="loading loading-spinner loading-sm" /> : null}
          Save Details
        </button>
      </div>
    </form>
  )
}
