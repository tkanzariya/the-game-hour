import { useEffect, useRef, useState } from 'react'
import { FileDropzone } from '@/components/booking'
import { upiPayLink, useCopy, useQrImage } from '@/hooks/useUpi'
import { getBookingFormContent } from '@/lib/booking/api'
import { BookingProblem, type BookingProblemInfo } from './BookingProblem'
import { UploadProgress } from './UploadProgress'

/** Set when the payer leaves to pay, so the upload is waiting for them when they come back. */
const PAYING_KEY = 'tgh-paying'

type BookingPaymentStepProps = {
  screenshot: File | null
  error?: string
  submitting?: boolean
  sent?: number
  problem?: BookingProblemInfo | null
  onScreenshotChange: (file: File | null) => void
  onPrevious: () => void
  onSubmit: () => void
}

export function BookingPaymentStep({
  screenshot,
  error,
  submitting,
  sent = 0,
  problem,
  onScreenshotChange,
  onPrevious,
  onSubmit,
}: BookingPaymentStepProps) {
  const { payment } = getBookingFormContent()
  const link = upiPayLink(payment.upiId, payment.upiPayeeName)
  const qr = useQrImage(link)
  const { copy, label } = useCopy()
  const uploadRef = useRef<HTMLElement>(null)
  const [returned, setReturned] = useState(false)
  const attached = screenshot !== null

  function leaveToPay() {
    sessionStorage.setItem(PAYING_KEY, '1')
  }

  useEffect(() => {
    // Back from the payment app: either the tab was kept, or the phone reloaded it.
    const welcomeBack = () => {
      if (document.visibilityState !== 'visible') return
      if (attached || !sessionStorage.getItem(PAYING_KEY)) return
      sessionStorage.removeItem(PAYING_KEY)
      setReturned(true)
      uploadRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    const timer = window.setTimeout(welcomeBack, 400)
    document.addEventListener('visibilitychange', welcomeBack)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', welcomeBack)
    }
  }, [attached])

  return (
    <div className="flex min-w-0 flex-col gap-5 sm:gap-6">
      <div role="alert" className="alert alert-warning">
        <span className="min-w-0 text-sm leading-relaxed sm:text-base">
          <strong>Your booking is not saved yet.</strong> {payment.screenshotRequired}
        </span>
      </div>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-6">
        <section className="card min-w-0 overflow-hidden bg-primary text-primary-content shadow-lg">
          <div className="card-body min-w-0 items-center gap-3 p-4 text-center sm:p-6">
            <h2 className="card-title font-heading text-lg sm:text-xl">
              {payment.title}
            </h2>
            <p className="text-sm leading-relaxed opacity-90">{payment.intro}</p>
            {/* Phones and tablets only: a computer has no UPI app to open. */}
            <a
              className="btn btn-secondary btn-lg w-full pointer-fine:hidden"
              href={link}
              onClick={leaveToPay}
            >
              Pay with UPI app
            </a>
            <p className="text-sm leading-relaxed pointer-fine:hidden">
              If your app declines the payment, copy the UPI ID and pay from inside the
              app.
            </p>
            <p className="w-full min-w-0 text-sm break-all">
              UPI ID:{' '}
              <span className="font-heading font-semibold select-all">
                {payment.upiId}
              </span>
            </p>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                leaveToPay()
                void copy(payment.upiId)
              }}
            >
              {label(payment.upiId, 'Copy UPI ID')}
            </button>
            <p className="text-sm opacity-90">Or scan this code from another screen.</p>
            <div className="rounded-box aspect-square w-full max-w-[220px] bg-base-100 p-2">
              {qr ? (
                <img
                  src={qr}
                  alt={`UPI QR code for ${payment.upiId}`}
                  className="w-full"
                />
              ) : null}
            </div>
            <div className="divider my-1 w-full text-xs uppercase">
              Or bank transfer
            </div>
            <dl className="w-full min-w-0 space-y-3 text-left text-sm">
              <BankRow label="Bank" value={payment.bank.name} />
              <BankRow label="Name" value={payment.bank.accountName} />
              <BankRow label="Account" value={payment.bank.accountNumber} selectAll />
              <BankRow label="IFSC" value={payment.bank.ifsc} selectAll />
            </dl>
          </div>
        </section>

        <div className="flex min-w-0 flex-col gap-5">
          <section className="card card-border min-w-0 overflow-hidden bg-base-100">
            <div className="card-body min-w-0 gap-4 p-4 sm:p-6">
              <h3 className="card-title font-heading text-lg">How to pay</h3>
              <ol className="space-y-3">
                {payment.steps.map((item, i) => (
                  <li key={item.title} className="flex min-w-0 items-start gap-3">
                    <span className="bg-primary text-primary-content mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold">
                      {i + 1}
                    </span>
                    <span className="min-w-0 text-sm leading-relaxed">
                      <strong>{item.title}:</strong> {item.body}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="text-sm leading-relaxed">
                {payment.help.split('+91')[0]}
                <a
                  href={`tel:${payment.helpPhone}`}
                  className="link link-hover font-semibold"
                >
                  +91 99240 07700
                </a>
              </p>
            </div>
          </section>

          <section
            ref={uploadRef}
            className={`card card-border min-w-0 overflow-hidden bg-base-100 ${
              returned && !screenshot ? 'border-secondary border-4' : ''
            }`}
          >
            <div className="card-body min-w-0 p-4 sm:p-6">
              {returned && !screenshot ? (
                <p className="font-heading text-lg font-semibold">
                  Paid? Add your screenshot.
                </p>
              ) : null}
              <FileDropzone
                id="payment_screenshot"
                label="Payment screenshot"
                required
                file={screenshot}
                error={error}
                onChange={onScreenshotChange}
              />
            </div>
          </section>
        </div>
      </div>

      {problem ? <BookingProblem problem={problem} /> : null}

      {!screenshot ? (
        <p className="text-error text-center text-sm font-semibold">
          Attach a payment screenshot, then submit. Your booking is not saved yet.
        </p>
      ) : null}

      <form
        className="bg-base-100 sticky bottom-0 z-50 flex flex-col gap-3 py-3 sm:flex-row sm:flex-wrap sm:justify-center"
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
      >
        {submitting ? <UploadProgress sent={sent} /> : null}
        <button
          type="button"
          className="btn btn-lg sm:min-w-40"
          onClick={onPrevious}
          disabled={submitting}
        >
          Previous
        </button>
        <button
          type="submit"
          className="btn btn-primary btn-lg sm:min-w-40"
          disabled={submitting}
        >
          {submitting ? 'Submitting…' : 'Submit booking'}
        </button>
      </form>
    </div>
  )
}

function BankRow({
  label,
  value,
  selectAll,
}: {
  label: string
  value: string
  selectAll?: boolean
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs tracking-wide uppercase opacity-80">{label}</dt>
      <dd
        className={`mt-0.5 font-semibold break-words ${selectAll ? 'select-all' : ''}`}
      >
        {value}
      </dd>
    </div>
  )
}
