import { useCallback, useEffect, useRef, useState } from 'react'
import { FileDropzone, PaymentOptions } from '@/components/booking'
import { getBookingFormContent } from '@/lib/booking/api'
import { hasFlag, PAID_KEY, PAYING_KEY, setFlag } from '@/lib/booking/draft'
import { BookingProblem, type BookingProblemInfo } from './BookingProblem'
import { UploadProgress } from './UploadProgress'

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
  const topRef = useRef<HTMLDivElement>(null)
  // First the ways to pay, then the upload. Never both.
  const [paid, setPaid] = useState(() => screenshot !== null || hasFlag(PAID_KEY))

  function leaveToPay() {
    setFlag(PAYING_KEY, true)
  }

  const showUpload = useCallback((show: boolean) => {
    setFlag(PAYING_KEY, false)
    setFlag(PAID_KEY, show)
    setPaid(show)
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  useEffect(() => {
    // Back from the payment app: either the tab was kept, or the phone reloaded it.
    const welcomeBack = () => {
      if (document.visibilityState !== 'visible') return
      if (hasFlag(PAYING_KEY)) showUpload(true)
    }
    const timer = window.setTimeout(welcomeBack, 400)
    document.addEventListener('visibilitychange', welcomeBack)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', welcomeBack)
    }
  }, [showUpload])

  return (
    <div
      ref={topRef}
      className="mx-auto flex w-full max-w-lg min-w-0 scroll-mt-24 flex-col gap-5"
    >
      <section className="card card-border min-w-0 bg-base-100">
        <div className="card-body min-w-0 gap-4 p-4 sm:p-6">
          {paid ? (
            <>
              <h2 className="card-title font-heading text-xl">
                Upload your payment screenshot
              </h2>
              <p className="text-sm leading-relaxed">
                <strong>{payment.screenshotRequired}</strong>
              </p>
              <FileDropzone
                id="payment_screenshot"
                label="Payment screenshot"
                required
                file={screenshot}
                error={error}
                onChange={onScreenshotChange}
              />
              <button
                type="button"
                className="link self-center text-sm"
                disabled={submitting}
                onClick={() => showUpload(false)}
              >
                Not paid yet? See the ways to pay
              </button>
            </>
          ) : (
            <>
              <h2 className="card-title font-heading text-xl">{payment.title}</h2>
              <ol className="list-inside list-decimal space-y-1 rounded-box bg-warning/20 p-3 text-sm leading-relaxed">
                {payment.steps.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
              <PaymentOptions onLeave={leaveToPay} />
              <button
                type="button"
                className="btn w-full btn-outline btn-lg"
                onClick={() => showUpload(true)}
              >
                I've paid, add screenshot
              </button>
              <p className="text-center text-sm">
                {payment.help.split('+91')[0]}
                <a
                  href={`tel:${payment.helpPhone}`}
                  className="link font-semibold link-hover"
                >
                  +91 99240 07700
                </a>
              </p>
            </>
          )}
        </div>
      </section>

      {problem ? <BookingProblem problem={problem} /> : null}

      <form
        className="sticky bottom-0 z-50 flex flex-col gap-3 bg-base-100 py-3 sm:flex-row sm:flex-wrap sm:justify-center"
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
        {paid ? (
          <button
            type="submit"
            className="btn btn-lg btn-primary sm:min-w-40"
            disabled={submitting}
          >
            {submitting ? 'Submitting…' : 'Submit booking'}
          </button>
        ) : null}
      </form>
    </div>
  )
}
