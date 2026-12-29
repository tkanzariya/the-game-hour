import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { TextAreaField, TextField } from '@/components/booking'
import { FormSheet } from '@/components/ops/inventory/FormSheet'
import { ROUTES } from '@/constants/routes'
import { gmailLink, mailtoLink, whatsappLink, whatsappNumber } from '@/lib/ops/invoice'
import type { InvoiceChannel } from '@/lib/ops/types'
import { cn } from '@/utils/cn'
import { saveBlob } from './saveBlob'

export type SendValues = {
  to: string
  subject: string
  message: string
  phone: string
  whatsappMessage: string
}

export type SendMethod = 'email' | 'app' | 'whatsapp'

type SendSheetProps = {
  open: boolean
  initial: SendValues
  /** The finished PDF. It is made as the box opens, so apps can be opened straight from the click. */
  pdf: Blob | null
  pdfError: string | null
  fileName: string
  /** False when the server has no email key, so sending from here cannot work. */
  mailReady: boolean
  mailFrom: string
  sending: boolean
  error: string | null
  serverErrors: Partial<Record<'to' | 'subject' | 'message' | 'pdf', string>>
  onClose: () => void
  onSendEmail: (values: SendValues) => void | Promise<void>
  /** Another app was opened with the invoice: record it. */
  onOpened: (
    channel: Exclude<InvoiceChannel, 'email'>,
    to: string,
    subject: string,
  ) => void
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const METHODS: { value: SendMethod; label: string }[] = [
  { value: 'email', label: 'Send Email' },
  { value: 'app', label: 'Email App' },
  { value: 'whatsapp', label: 'WhatsApp' },
]

/** Phones can hand the PDF itself to WhatsApp through the share menu. */
function canShareFile(file: File | null): boolean {
  if (!file || typeof navigator.canShare !== 'function') return false
  return (
    window.matchMedia('(pointer: coarse)').matches &&
    navigator.canShare({ files: [file] })
  )
}

function openInNewTab(url: string): void {
  const link = document.createElement('a')
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  document.body.appendChild(link)
  link.click()
  link.remove()
}

/**
 * Three ways to get the invoice to the customer. Mount a fresh one (change its `key`) each time it
 * opens so the messages start from the current payment state.
 */
export function SendSheet({
  open,
  initial,
  pdf,
  pdfError,
  fileName,
  mailReady,
  mailFrom,
  sending,
  error,
  serverErrors,
  onClose,
  onSendEmail,
  onOpened,
}: SendSheetProps) {
  const [method, setMethod] = useState<SendMethod>(mailReady ? 'email' : 'app')
  const [values, setValues] = useState<SendValues>(initial)
  const [attempted, setAttempted] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const file = useMemo(
    () => (pdf ? new File([pdf], fileName, { type: 'application/pdf' }) : null),
    [pdf, fileName],
  )
  const shareable = canShareFile(file)

  const clientErrors = useMemo(() => {
    const errors: Partial<Record<keyof SendValues, string>> = {}
    if (method === 'whatsapp') {
      if (values.phone.trim() && !whatsappNumber(values.phone)) {
        errors.phone =
          'Enter a valid mobile number, or leave it empty to pick the chat.'
      }
      if (!values.whatsappMessage.trim()) errors.whatsappMessage = 'Enter a message.'
    } else {
      if (!EMAIL.test(values.to.trim())) errors.to = 'Enter a valid email address.'
      if (!values.subject.trim()) errors.subject = 'Enter a subject.'
      if (!values.message.trim()) errors.message = 'Enter a message.'
    }
    return errors
  }, [method, values])
  const errors: Partial<Record<keyof SendValues, string>> = attempted
    ? { ...clientErrors, ...serverErrors }
    : serverErrors

  const dirty = JSON.stringify(values) !== JSON.stringify(initial)
  const patch = (key: keyof SendValues, value: string) => {
    setValues((current) => ({ ...current, [key]: value }))
    setNote(null)
  }

  /** Checks the fields and that the PDF is ready. */
  const ready = (): boolean => {
    setAttempted(true)
    setNote(null)
    if (Object.keys(clientErrors).length > 0) return false
    if (!file) {
      setNote(pdfError ?? 'The PDF is still being made. Try again in a moment.')
      return false
    }
    return true
  }

  const openMailApp = () => {
    if (!ready() || !pdf) return
    const to = values.to.trim()
    const link = document.createElement('a')
    link.href = mailtoLink(to, values.subject, values.message)
    link.click()
    window.setTimeout(() => saveBlob(pdf, fileName), 400)
    setNote(
      'The PDF is downloading: attach it to the email. If no email app opened, use “Open in Gmail”.',
    )
    onOpened('mailto', to, values.subject)
  }

  const openGmail = () => {
    if (!ready() || !pdf) return
    const to = values.to.trim()
    openInNewTab(gmailLink(to, values.subject, values.message))
    saveBlob(pdf, fileName)
    setNote('Gmail opened in a new tab. Attach the PDF that just downloaded.')
    onOpened('gmail', to, values.subject)
  }

  const openChat = () => {
    if (!ready() || !pdf) return
    openInNewTab(whatsappLink(values.phone, values.whatsappMessage))
    saveBlob(pdf, fileName)
    setNote('WhatsApp opened. Attach the PDF that just downloaded, then press send.')
    onOpened('whatsapp', whatsappNumber(values.phone), fileName)
  }

  const sharePdf = () => {
    if (!ready() || !file) return
    navigator
      .share({ files: [file], text: values.whatsappMessage })
      .then(() => onOpened('whatsapp', whatsappNumber(values.phone), fileName))
      .catch((shareError: unknown) => {
        if (shareError instanceof DOMException && shareError.name === 'AbortError')
          return
        setNote('Sharing did not work on this device. Use “Open chat” instead.')
      })
  }

  const submit = () => {
    if (method === 'app') return openMailApp()
    if (method === 'whatsapp') return shareable ? sharePdf() : openChat()
    if (!ready()) return
    return onSendEmail({ ...values, to: values.to.trim() })
  }

  const submitLabel =
    method === 'email'
      ? 'Send Email'
      : method === 'app'
        ? 'Open App'
        : shareable
          ? 'Share PDF'
          : 'Open Chat'

  return (
    <FormSheet
      open={open}
      title="Send Invoice"
      submitLabel={submitLabel}
      saving={sending}
      dirty={dirty}
      error={error}
      onClose={onClose}
      onSubmit={submit}
    >
      <div role="group" aria-label="How to send" className="join w-full">
        {METHODS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={method === option.value}
            className={cn(
              'btn join-item h-11 flex-1 px-2',
              method === option.value ? 'btn-primary' : 'btn-outline border-base-300',
            )}
            onClick={() => {
              setMethod(option.value)
              setAttempted(false)
              setNote(null)
            }}
          >
            {option.label}
          </button>
        ))}
      </div>

      <p className="text-base-content/70 flex flex-wrap items-center gap-2 text-sm">
        {pdf ? (
          <>PDF ready: {fileName}</>
        ) : pdfError ? (
          <>
            <span className="text-error break-words">{pdfError}</span>
            <button
              type="button"
              className="btn h-11"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          </>
        ) : (
          <>
            <span className="loading loading-spinner loading-xs" /> Making the PDF
          </>
        )}
      </p>

      {method === 'email' ? (
        mailReady ? (
          <p className="text-base-content/70 text-sm">
            Sent from <strong>{mailFrom}</strong> with the PDF attached.
          </p>
        ) : (
          <div role="status" className="alert alert-warning text-sm">
            <span>
              Sending from the site is not set up yet.{' '}
              <Link to={ROUTES.opsSettings} className="link font-semibold">
                Add the Resend key in Settings
              </Link>
              , or use Email App or WhatsApp.
            </span>
          </div>
        )
      ) : null}

      {method === 'whatsapp' ? (
        <>
          <TextField
            id="inv-wa-phone"
            label="Customer's WhatsApp Number"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            hint="Ten digit numbers get +91. Leave empty to pick the chat yourself."
            value={values.phone}
            error={errors.phone}
            onChange={(e) => patch('phone', e.target.value)}
          />
          <TextAreaField
            id="inv-wa-message"
            label="Message"
            required
            rows={9}
            maxLength={1500}
            value={values.whatsappMessage}
            error={errors.whatsappMessage}
            onChange={(e) => patch('whatsappMessage', e.target.value)}
          />
          <p className="text-base-content/70 -mt-2 text-sm">
            {shareable
              ? '“Share PDF” opens your share menu with the PDF attached: choose WhatsApp, then the customer.'
              : '“Open Chat” opens WhatsApp with this message and downloads the PDF for you to attach. WhatsApp does not let websites attach files on a computer.'}
          </p>
          {shareable ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm w-fit"
              onClick={openChat}
            >
              Open the customer’s chat instead
            </button>
          ) : null}
        </>
      ) : (
        <>
          <TextField
            id="inv-mail-to"
            label="To"
            required
            type="email"
            inputMode="email"
            autoComplete="off"
            value={values.to}
            error={errors.to}
            onChange={(e) => patch('to', e.target.value)}
          />
          <TextField
            id="inv-mail-subject"
            label="Subject"
            required
            maxLength={200}
            value={values.subject}
            error={errors.subject}
            onChange={(e) => patch('subject', e.target.value)}
          />
          <TextAreaField
            id="inv-mail-message"
            label="Message"
            required
            rows={11}
            maxLength={5000}
            value={values.message}
            error={errors.message}
            onChange={(e) => patch('message', e.target.value)}
          />
          {method === 'app' ? (
            <>
              <p className="text-base-content/70 -mt-2 text-sm">
                Opens your own email with this message and downloads the PDF for you to
                attach.
              </p>
              <button type="button" className="btn h-11 w-fit" onClick={openGmail}>
                Open in Gmail
              </button>
            </>
          ) : null}
        </>
      )}

      {note ? (
        <div role="status" className="alert alert-info text-sm">
          <span>{note}</span>
        </div>
      ) : null}
    </FormSheet>
  )
}
