import { useMemo, useState } from 'react'
import { TextAreaField, TextField } from '@/components/booking'
import { FormSheet } from '@/components/ops/inventory/FormSheet'

export type InvoiceEmailValues = { to: string; subject: string; message: string }

type EmailSheetProps = {
  open: boolean
  initial: InvoiceEmailValues
  /** False when the server has no email key, so sending from here cannot work. */
  mailReady: boolean
  sending: boolean
  error: string | null
  serverErrors: Partial<Record<keyof InvoiceEmailValues, string>>
  onClose: () => void
  onSend: (values: InvoiceEmailValues) => void | Promise<void>
  /** Opens the person's own email app with the same message (the PDF is downloaded to attach). */
  onMailApp: (values: InvoiceEmailValues) => void | Promise<void>
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Prefilled email for the invoice. Mount a fresh one (change its `key`) each time it opens so the
 * message starts from the current payment state.
 */
export function EmailSheet({
  open,
  initial,
  mailReady,
  sending,
  error,
  serverErrors,
  onClose,
  onSend,
  onMailApp,
}: EmailSheetProps) {
  const [values, setValues] = useState<InvoiceEmailValues>(initial)
  const [attempted, setAttempted] = useState(false)

  const clientErrors = useMemo(() => {
    const errors: Partial<Record<keyof InvoiceEmailValues, string>> = {}
    if (!EMAIL.test(values.to.trim())) errors.to = 'Enter a valid email address.'
    if (!values.subject.trim()) errors.subject = 'Enter a subject.'
    if (!values.message.trim()) errors.message = 'Enter a message.'
    return errors
  }, [values])
  const errors = attempted ? { ...clientErrors, ...serverErrors } : serverErrors

  const dirty =
    values.to !== initial.to ||
    values.subject !== initial.subject ||
    values.message !== initial.message

  const patch = (key: keyof InvoiceEmailValues, value: string) =>
    setValues((current) => ({ ...current, [key]: value }))

  const submit = () => {
    setAttempted(true)
    if (Object.keys(clientErrors).length > 0) return
    return onSend({ ...values, to: values.to.trim() })
  }

  return (
    <FormSheet
      open={open}
      title="Email Invoice"
      submitLabel="Send Email"
      saving={sending}
      dirty={dirty}
      error={error}
      onClose={onClose}
      onSubmit={submit}
    >
      {!mailReady ? (
        <div role="status" className="alert alert-warning text-sm">
          <span>
            Sending from here is not set up on the server yet. Use “Open in my email
            app” below, and attach the PDF that downloads.
          </span>
        </div>
      ) : null}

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
        rows={12}
        maxLength={5000}
        value={values.message}
        error={errors.message}
        onChange={(e) => patch('message', e.target.value)}
      />
      <p className="text-base-content/70 -mt-2 text-sm">
        The invoice PDF is attached automatically.
      </p>
      <button
        type="button"
        className="btn btn-ghost btn-sm w-fit"
        disabled={sending}
        onClick={() => {
          setAttempted(true)
          if (Object.keys(clientErrors).length > 0) return
          void onMailApp({ ...values, to: values.to.trim() })
        }}
      >
        Open in my email app instead
      </button>
    </FormSheet>
  )
}
