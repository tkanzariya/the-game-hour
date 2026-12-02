import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { DatePickerField, TextAreaField, TextField } from '@/components/booking'
import Icon from '@/components/Icon/Icon'
import {
  EmailSheet,
  type InvoiceEmailValues,
} from '@/components/ops/invoices/EmailSheet'
import {
  amountOf,
  buildInvoiceModel,
  defaultItemName,
  invoiceFigures,
} from '@/components/ops/invoices/invoiceModel'
import { ROUTES } from '@/constants/routes'
import {
  fetchEvent,
  fetchInvoiceSignature,
  loadInvoiceData,
  saveInvoice,
  sendInvoiceEmail,
} from '@/lib/ops/api'
import { useOpsAuth } from '@/lib/ops/auth'
import {
  clockTime,
  emailDraft,
  inr,
  isValidInvoiceNumber,
  longDate,
  type GstMode,
  type PaymentState,
} from '@/lib/ops/invoice'
import { todayYmd } from '@/lib/ops/inventory'
import { useOpsToast } from '@/lib/ops/toast'
import type {
  InvoiceData,
  InvoiceFieldErrors,
  InvoiceInput,
  InvoiceSend,
  OpsEventDetail,
} from '@/lib/ops/types'
import { cn } from '@/utils/cn'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | {
      status: 'ready'
      event: OpsEventDetail
      data: InvoiceData
      signature: string | null
    }

const STATE_LABEL: Record<PaymentState, string> = {
  unpaid: 'Not paid yet',
  advance: 'Advance received',
  paid: 'Paid in full',
}

const STATE_BADGE: Record<PaymentState, string> = {
  unpaid: 'badge-warning',
  advance: 'badge-info',
  paid: 'badge-success',
}

export default function OpsInvoicePage() {
  const { id = '' } = useParams()
  const [state, setState] = useState<LoadState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const [eventResult, dataResult] = await Promise.all([
        fetchEvent(id),
        loadInvoiceData(id),
      ])
      if (cancelled) return
      if (!eventResult.ok) {
        setState({ status: 'error', error: eventResult.error })
        return
      }
      if (!dataResult.ok) {
        setState({ status: 'error', error: dataResult.error })
        return
      }
      const signature = dataResult.has_signature ? await fetchInvoiceSignature() : null
      if (cancelled) return
      setState({
        status: 'ready',
        event: eventResult.event,
        data: dataResult,
        signature,
      })
    })()
    return () => {
      cancelled = true
    }
  }, [id])

  if (state.status === 'loading') {
    return (
      <div className="flex justify-center py-16" role="status">
        <span className="loading loading-spinner loading-lg" aria-label="Loading" />
      </div>
    )
  }
  if (state.status === 'error') {
    return (
      <div className="flex flex-col gap-4">
        <BackLink to={ROUTES.opsEvents} label="Events" />
        <div role="alert" className="alert alert-error">
          <span>{state.error}</span>
        </div>
      </div>
    )
  }
  return (
    <InvoiceEditor event={state.event} data={state.data} signature={state.signature} />
  )
}

function initialForm(event: OpsEventDetail, data: InvoiceData): InvoiceInput {
  const saved = data.invoice
  if (saved) {
    return {
      invoice_number: saved.invoice_number,
      invoice_date: saved.invoice_date,
      item_name: saved.item_name,
      hours: saved.hours != null ? String(saved.hours) : '',
      gst_mode: saved.gst_mode,
      amount: String(saved.amount),
      bill_name: saved.bill_name,
      bill_address: saved.bill_address,
      bill_phone: saved.bill_phone,
      bill_email: saved.bill_email,
      sync_event_price: false,
    }
  }
  const billName =
    event.event_category === 'corporate' && event.company_name
      ? event.company_name
      : event.contact_name
  return {
    invoice_number: data.suggested_number,
    invoice_date: todayYmd(),
    item_name: defaultItemName(event.event_type),
    hours: '1.5',
    // The event price is normally the amount the customer pays, so GST sits inside it.
    gst_mode: 'inclusive',
    amount: event.price != null ? String(event.price) : '',
    bill_name: billName,
    bill_address: event.address,
    bill_phone: event.phone,
    bill_email: event.email,
    sync_event_price: false,
  }
}

const snapshot = (form: InvoiceInput): string =>
  JSON.stringify({ ...form, sync_event_price: false })

function validate(form: InvoiceInput): InvoiceFieldErrors {
  const errors: InvoiceFieldErrors = {}
  if (!isValidInvoiceNumber(form.invoice_number)) {
    errors.invoice_number =
      'Use INV_ then the year, month and number, like INV_20261101.'
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.invoice_date)) {
    errors.invoice_date = 'Choose the invoice date.'
  }
  if (!form.item_name.trim())
    errors.item_name = 'Enter what the invoice is for, like Birthday Game.'
  if (form.hours.trim() !== '') {
    const hours = Number(form.hours)
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
      errors.hours = 'Enter the hours, like 1.5 or 2.'
    }
  }
  const amount = Number(form.amount)
  if (form.amount.trim() === '' || !Number.isFinite(amount) || amount < 0) {
    errors.amount = 'Enter the price, like 8000.'
  }
  if (!form.bill_name.trim()) errors.bill_name = 'Enter the customer name.'
  if (form.bill_phone.trim()) {
    const digits = form.bill_phone.replace(/\D+/g, '')
    if (digits.length < 8 || digits.length > 15)
      errors.bill_phone = 'Enter a valid phone number.'
  }
  if (
    form.bill_email.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.bill_email.trim())
  ) {
    errors.bill_email = 'Enter a valid email address.'
  }
  return errors
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function InvoiceEditor({
  event: initialEvent,
  data,
  signature,
}: {
  event: OpsEventDetail
  data: InvoiceData
  signature: string | null
}) {
  const { csrf } = useOpsAuth()
  const { notify } = useOpsToast()

  const [event, setEvent] = useState(initialEvent)
  const [saved, setSaved] = useState(data.invoice)
  const [sends, setSends] = useState<InvoiceSend[]>(data.sends)
  const [form, setForm] = useState<InvoiceInput>(() => initialForm(initialEvent, data))
  const [baseline, setBaseline] = useState(() =>
    data.invoice ? snapshot(initialForm(initialEvent, data)) : '',
  )
  const [attempted, setAttempted] = useState(false)
  const [serverErrors, setServerErrors] = useState<InvoiceFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'save' | 'download' | 'email' | null>(null)

  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewBusy, setPreviewBusy] = useState(false)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const previewUrlRef = useRef<string | null>(null)

  const [emailOpen, setEmailOpen] = useState(false)
  const [emailKey, setEmailKey] = useState(0)
  const [emailInitial, setEmailInitial] = useState<InvoiceEmailValues>({
    to: '',
    subject: '',
    message: '',
  })
  const [emailError, setEmailError] = useState<string | null>(null)
  const [emailServerErrors, setEmailServerErrors] = useState<
    Partial<Record<keyof InvoiceEmailValues, string>>
  >({})

  const figures = useMemo(() => invoiceFigures(form, event), [form, event])
  const { totals, payments } = figures
  const clientErrors = useMemo(() => validate(form), [form])
  const errors: InvoiceFieldErrors = attempted
    ? { ...clientErrors, ...serverErrors }
    : serverErrors
  const dirty = saved === null || snapshot(form) !== baseline
  const priceDiffers = Math.abs((event.price ?? 0) - totals.total) > 0.004

  const patch = <K extends keyof InvoiceInput>(key: K, value: InvoiceInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setServerErrors((current) => {
      if (!current[key]) return current
      const rest = { ...current }
      delete rest[key]
      return rest
    })
  }

  const setMode = (mode: GstMode) => {
    setForm((current) => ({
      ...current,
      gst_mode: mode,
      // With GST added the invoice total is higher than the price on the event, so offer to update it.
      sync_event_price: mode === 'exclusive',
    }))
  }

  /** The PDF for what is on screen right now, saved or not. */
  const renderBlob = useCallback(async (): Promise<Blob> => {
    const [{ renderInvoicePdf }, model] = await Promise.all([
      import('@/components/ops/invoices/renderInvoicePdf'),
      buildInvoiceModel({ profile: data.profile, event, form, signature }),
    ])
    return renderInvoicePdf(model)
  }, [data.profile, event, form, signature])

  // Keep the preview in step with the form while it is open.
  useEffect(() => {
    if (!previewOpen) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        setPreviewBusy(true)
        try {
          const blob = await renderBlob()
          if (cancelled) return
          const url = URL.createObjectURL(blob)
          if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
          previewUrlRef.current = url
          setPreviewUrl(url)
          setPreviewError(null)
        } catch {
          if (!cancelled)
            setPreviewError(
              'The preview could not be made. Check the details and try again.',
            )
        } finally {
          if (!cancelled) setPreviewBusy(false)
        }
      })()
    }, 600)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [previewOpen, renderBlob])

  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    },
    [],
  )

  /** Save the invoice. Everything that makes a PDF saves first, so the number is never used twice. */
  const persist = async (): Promise<boolean> => {
    setAttempted(true)
    setFormError(null)
    if (Object.keys(clientErrors).length > 0) {
      setFormError('Check the highlighted fields.')
      return false
    }
    const result = await saveInvoice(event.id, form, csrf)
    if (!result.ok) {
      setServerErrors(result.fieldErrors ?? {})
      setFormError(result.error)
      return false
    }
    setSaved(result.invoice)
    setSends(result.sends)
    setServerErrors({})
    let nextForm = form
    if (result.eventPriceUpdated) {
      setEvent((current) => ({ ...current, price: result.invoice.total }))
      nextForm = { ...form, sync_event_price: false }
      setForm(nextForm)
    }
    setBaseline(snapshot(nextForm))
    if (result.eventPriceUpdated === false) {
      notify('Invoice saved, but the event price could not be updated')
    }
    return true
  }

  const save = async () => {
    setBusy('save')
    const ok = await persist()
    setBusy(null)
    if (ok) notify('Invoice saved')
  }

  const fileName =
    `Invoice - ${form.bill_name.trim() || 'Customer'} ${form.invoice_number}.pdf`
      .replace(/[\\/:*?"<>|]+/g, '')
      .replace(/\s+/g, ' ')

  const download = async () => {
    setBusy('download')
    try {
      if (!(await persist())) return
      saveBlob(await renderBlob(), fileName)
      notify('Invoice downloaded')
    } catch {
      setFormError('The PDF could not be made. Please try again.')
    } finally {
      setBusy(null)
    }
  }

  const openEmail = async () => {
    setBusy('email')
    const ok = await persist()
    setBusy(null)
    if (!ok) return
    const draft = emailDraft({
      customerName: form.bill_name,
      invoiceNumber: form.invoice_number,
      itemName: form.item_name,
      eventDate: event.event_date,
      eventTime: event.event_time,
      total: totals.total,
      payments,
      companyName: data.profile.company_name,
      signatory: data.profile.signatory,
      phone: data.profile.phone,
    })
    setEmailInitial({
      to: form.bill_email.trim(),
      subject: draft.subject,
      message: draft.body,
    })
    setEmailError(null)
    setEmailServerErrors({})
    setEmailKey((key) => key + 1)
    setEmailOpen(true)
  }

  const sendEmail = async (values: InvoiceEmailValues) => {
    setBusy('email')
    setEmailError(null)
    setEmailServerErrors({})
    try {
      const blob = await renderBlob()
      const result = await sendInvoiceEmail(
        event.id,
        {
          to: values.to,
          subject: values.subject,
          message: values.message,
          paymentState: payments.state,
          due: payments.due,
        },
        blob,
        `${form.invoice_number}.pdf`,
        csrf,
      )
      if (!result.ok) {
        setEmailError(result.error)
        setEmailServerErrors(result.fieldErrors ?? {})
        return
      }
      setSends(result.sends)
      setEmailOpen(false)
      notify(`Invoice emailed to ${values.to}`)
    } catch {
      setEmailError('The PDF could not be made. Please try again.')
    } finally {
      setBusy(null)
    }
  }

  const openMailApp = async (values: InvoiceEmailValues) => {
    setBusy('email')
    try {
      saveBlob(await renderBlob(), fileName)
      const query = `subject=${encodeURIComponent(values.subject)}&body=${encodeURIComponent(values.message)}`
      window.location.href = `mailto:${encodeURIComponent(values.to)}?${query}`
      setEmailOpen(false)
      notify('PDF downloaded. Attach it to the email that opened.')
    } catch {
      setEmailError('The PDF could not be made. Please try again.')
    } finally {
      setBusy(null)
    }
  }

  const eventPath = `${ROUTES.opsEvents}/${event.id}`
  const profileIncomplete = !data.profile.gstin || !data.profile.upi_id

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <BackLink to={eventPath} label="Event" />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-semibold">Invoice</h1>
          <span className={cn('badge', STATE_BADGE[payments.state])}>
            {STATE_LABEL[payments.state]}
          </span>
          {saved ? (
            <span className="badge badge-outline">{saved.invoice_number}</span>
          ) : (
            <span className="badge badge-ghost">Not saved yet</span>
          )}
        </div>
        <p className="text-base-content/70 text-sm">
          {event.display_name} · {longDate(event.event_date)}
          {event.event_time ? ` at ${clockTime(event.event_time)}` : ''}
        </p>
      </div>

      {profileIncomplete ? (
        <div role="status" className="alert alert-warning text-sm">
          <span>
            Your GSTIN or UPI details are missing, so they will not appear on the
            invoice.{' '}
            <Link to={ROUTES.opsSettings} className="link font-semibold">
              Add them in Settings
            </Link>
            .
          </span>
        </div>
      ) : null}

      {formError ? (
        <div role="alert" className="alert alert-error">
          <span>{formError}</span>
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6">
          <section className="card card-border bg-base-100">
            <div className="card-body gap-5 p-4 sm:p-6">
              <h2 className="font-heading text-lg font-semibold">Invoice</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  id="invoice-number"
                  label="Invoice Number"
                  required
                  autoComplete="off"
                  maxLength={24}
                  value={form.invoice_number}
                  readOnly={saved !== null}
                  hint={
                    saved
                      ? 'The number stays the same each time you send this invoice.'
                      : 'Suggested from the event month. You can change it before saving.'
                  }
                  error={errors.invoice_number}
                  onChange={(e) =>
                    patch('invoice_number', e.target.value.toUpperCase())
                  }
                />
                <DatePickerField
                  id="invoice-date"
                  label="Invoice Date"
                  required
                  minDate={null}
                  value={form.invoice_date}
                  error={errors.invoice_date}
                  onChange={(ymd) => patch('invoice_date', ymd)}
                />
              </div>
            </div>
          </section>

          <section className="card card-border bg-base-100">
            <div className="card-body gap-5 p-4 sm:p-6">
              <h2 className="font-heading text-lg font-semibold">Bill To</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  id="bill-name"
                  label="Customer Name"
                  required
                  autoComplete="off"
                  maxLength={160}
                  value={form.bill_name}
                  error={errors.bill_name}
                  onChange={(e) => patch('bill_name', e.target.value)}
                />
                <TextField
                  id="bill-phone"
                  label="Phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  value={form.bill_phone}
                  error={errors.bill_phone}
                  onChange={(e) => patch('bill_phone', e.target.value)}
                />
              </div>
              <TextAreaField
                id="bill-address"
                label="Customer Address"
                rows={2}
                maxLength={500}
                value={form.bill_address}
                error={errors.bill_address}
                onChange={(e) => patch('bill_address', e.target.value)}
              />
              <TextField
                id="bill-email"
                label="Email"
                type="email"
                inputMode="email"
                autoComplete="off"
                hint="The invoice is emailed here. This is the customer's address, not the venue."
                value={form.bill_email}
                error={errors.bill_email}
                onChange={(e) => patch('bill_email', e.target.value)}
              />
            </div>
          </section>

          <section className="card card-border bg-base-100">
            <div className="card-body gap-5 p-4 sm:p-6">
              <h2 className="font-heading text-lg font-semibold">Item and Price</h2>
              <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_160px]">
                <TextField
                  id="item-name"
                  label="Item"
                  required
                  autoComplete="off"
                  maxLength={160}
                  placeholder="Birthday Game"
                  value={form.item_name}
                  error={errors.item_name}
                  onChange={(e) => patch('item_name', e.target.value)}
                />
                <TextField
                  id="item-hours"
                  label="Hours"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={0.5}
                  placeholder="1.5"
                  hint="Shown as Qty. Does not change the price."
                  value={form.hours}
                  error={errors.hours}
                  onChange={(e) => patch('hours', e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-3">
                <div
                  role="group"
                  aria-label="How GST is charged"
                  className="join w-full"
                >
                  {(
                    [
                      ['inclusive', 'GST included in event price'],
                      ['exclusive', 'Add GST on top'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={form.gst_mode === value}
                      className={cn(
                        'btn join-item h-11 flex-1 px-2',
                        form.gst_mode === value
                          ? 'btn-primary'
                          : 'btn-outline border-base-300',
                      )}
                      onClick={() => setMode(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <TextField
                  id="invoice-amount"
                  label={
                    form.gst_mode === 'inclusive'
                      ? 'Event Price (total the customer pays)'
                      : 'Price Before GST'
                  }
                  required
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  placeholder="13000"
                  hint={
                    form.gst_mode === 'inclusive'
                      ? `The price on the invoice is worked out so that price plus 18% GST is exactly ${inr(totals.total)}.`
                      : `18% GST is added to this price. The customer pays ${inr(totals.total)}.`
                  }
                  value={form.amount}
                  error={errors.amount}
                  onChange={(e) => patch('amount', e.target.value)}
                />
                {priceDiffers && amountOf(form.amount) > 0 ? (
                  <label className="flex cursor-pointer items-start gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-primary mt-0.5"
                      checked={form.sync_event_price}
                      onChange={(e) => patch('sync_event_price', e.target.checked)}
                    />
                    <span>
                      Update the event price from {inr(event.price ?? 0)} to{' '}
                      <strong>{inr(totals.total)}</strong>, the total with GST.
                    </span>
                  </label>
                ) : null}
              </div>
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-4">
          <section className="card card-border bg-base-100">
            <div className="card-body gap-3 p-4 sm:p-5">
              <h2 className="font-heading text-lg font-semibold">Amounts</h2>
              <dl className="flex flex-col gap-2 text-sm">
                <Row label="Taxable value" value={inr(totals.taxable)} />
                <Row label="CGST (9%)" value={inr(totals.cgst)} />
                <Row label="SGST (9%)" value={inr(totals.sgst)} />
                <Row label="Total tax (18%)" value={inr(totals.totalTax)} />
                <Row label="Total" value={inr(totals.total)} strong />
              </dl>
              <div className="divider my-0" />
              <h3 className="text-base-content/70 text-xs font-semibold tracking-wide uppercase">
                Payments on the event
              </h3>
              <dl className="flex flex-col gap-2 text-sm">
                {payments.advance > 0 ? (
                  <Row
                    label={`Advance${payments.advanceDate ? ` (${longDate(payments.advanceDate)})` : ''}`}
                    value={`-${inr(payments.advance)}`}
                  />
                ) : null}
                {payments.balance > 0 ? (
                  <Row
                    label={`Balance${payments.balanceDate ? ` (${longDate(payments.balanceDate)})` : ''}`}
                    value={`-${inr(payments.balance)}`}
                  />
                ) : null}
                {payments.paid === 0 ? (
                  <p className="text-base-content/60">No payment recorded yet.</p>
                ) : null}
                <Row label="Final due" value={inr(payments.due)} strong />
              </dl>
              {payments.mismatch ? (
                <p
                  role="alert"
                  className="text-warning-content bg-warning/20 rounded-box p-3 text-sm"
                >
                  Full payment is marked received, but the amounts recorded add up to{' '}
                  {inr(payments.paid)} and the total is {inr(totals.total)}. Check the
                  payments on the event.
                </p>
              ) : null}
              <p className="text-base-content/60 text-xs">
                Payment amounts come from the event, so the invoice always matches.{' '}
                <Link to={`${eventPath}?edit=1`} className="link">
                  Update payments
                </Link>
              </p>
            </div>
          </section>

          {sends.length > 0 ? (
            <section className="card card-border bg-base-100">
              <div className="card-body gap-3 p-4 sm:p-5">
                <h2 className="font-heading text-lg font-semibold">Sent</h2>
                <ul className="flex flex-col gap-3 text-sm">
                  {sends.map((send, index) => (
                    <li key={`${send.sent_at}-${index}`} className="flex flex-col">
                      <span className="font-medium">{send.sent_to}</span>
                      <span className="text-base-content/60">
                        {send.sent_at
                          ? new Date(send.sent_at).toLocaleString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: 'numeric',
                              minute: '2-digit',
                            })
                          : ''}
                        {' · '}
                        {STATE_LABEL[send.payment_state]}
                        {send.due > 0 ? `, ${inr(send.due)} due` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ) : null}
        </aside>
      </div>

      {previewOpen ? (
        <section className="card card-border bg-base-100">
          <div className="card-body gap-3 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-lg font-semibold">Preview</h2>
              {previewBusy ? (
                <span className="loading loading-spinner loading-sm" />
              ) : null}
            </div>
            {previewError ? (
              <div role="alert" className="alert alert-error text-sm">
                <span>{previewError}</span>
              </div>
            ) : null}
            {previewUrl ? (
              <iframe
                src={previewUrl}
                title="Invoice preview"
                className="border-base-300 h-[80vh] min-h-[560px] w-full rounded-box border"
              />
            ) : (
              <div className="flex h-64 items-center justify-center" role="status">
                <span
                  className="loading loading-spinner loading-lg"
                  aria-label="Making the preview"
                />
              </div>
            )}
          </div>
        </section>
      ) : null}

      <div className="bg-base-200/90 border-base-300 sticky bottom-0 -mx-4 flex flex-wrap items-center justify-end gap-3 border-t px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-box sm:border">
        {dirty && saved ? (
          <span className="text-base-content/70 mr-auto text-sm">Unsaved changes</span>
        ) : null}
        <button
          type="button"
          className="btn h-11"
          onClick={() => setPreviewOpen((open) => !open)}
        >
          {previewOpen ? 'Hide Preview' : 'Preview'}
        </button>
        <button
          type="button"
          className="btn h-11"
          disabled={busy !== null}
          onClick={() => void save()}
        >
          {busy === 'save' ? (
            <span className="loading loading-spinner loading-sm" />
          ) : null}
          {saved ? 'Save Changes' : 'Save Invoice'}
        </button>
        <button
          type="button"
          className="btn h-11 gap-2"
          disabled={busy !== null}
          onClick={() => void download()}
        >
          {busy === 'download' ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            <Icon name="download" size="sm" />
          )}
          Download PDF
        </button>
        <button
          type="button"
          className="btn btn-primary h-11 min-w-36"
          disabled={busy !== null}
          onClick={() => void openEmail()}
        >
          {busy === 'email' && !emailOpen ? (
            <span className="loading loading-spinner loading-sm" />
          ) : null}
          Email Invoice
        </button>
      </div>

      <EmailSheet
        key={emailKey}
        open={emailOpen}
        initial={emailInitial}
        mailReady={data.mail_ready}
        sending={busy === 'email'}
        error={emailError}
        serverErrors={emailServerErrors}
        onClose={() => setEmailOpen(false)}
        onSend={sendEmail}
        onMailApp={openMailApp}
      />
    </div>
  )
}

function Row({
  label,
  value,
  strong,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-base-content/70">{label}</dt>
      <dd className={cn('tabular-nums', strong && 'text-base font-semibold')}>
        {value}
      </dd>
    </div>
  )
}

function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="btn btn-ghost -ml-3 h-11 w-fit gap-2">
      <Icon name="arrow-left" size="sm" />
      {label}
    </Link>
  )
}
