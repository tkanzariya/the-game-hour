import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Seo } from '@/components/Seo'
import { PageTop } from '@/components/site'
import { StepIndicator, ToastNotice } from '@/components/booking'
import {
  BookingCategoryStep,
  BookingDetailsForm,
  BookingPaymentStep,
  BookingSuccess,
  type BookingProblemInfo,
} from '@/sections/booking'
import { trackEvent } from '@/lib/analytics/google'
import { getBookingTitle, submitBooking } from '@/lib/booking/api'
import { supportWhatsAppUrl } from '@/lib/booking/support'
import { shrinkImage } from '@/lib/booking/shrink-image'
import {
  clearBookingDraft,
  readBookingDraft,
  saveBookingDraft,
} from '@/lib/booking/draft'
import {
  emptyBookingDetails,
  parseEventCategory,
  type BookingDetails,
  type BookingFieldErrors,
  type EventCategory,
} from '@/lib/booking/types'
import { validateDetails } from '@/lib/booking/validation'
import { SITE } from '@/utils/constants'
import { buildSeo } from '@/utils/seo'
import { ROUTES, bookingSearch } from '@/constants/routes'

const STEP_LABELS = ['Event type', 'Event details', 'Advance payment']

export default function BookingPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const categoryFromUrl = parseEventCategory(
    new URLSearchParams(location.search).get('category'),
  )
  const [category, setCategory] = useState<EventCategory | null>(categoryFromUrl)
  const [draft] = useState(() =>
    categoryFromUrl ? readBookingDraft(categoryFromUrl) : null,
  )
  const [step, setStep] = useState<1 | 2>(draft?.step ?? 1)
  const [details, setDetails] = useState<BookingDetails>(
    () => draft?.details ?? emptyBookingDetails(categoryFromUrl ?? 'social'),
  )
  const [restored, setRestored] = useState(draft !== null)
  const [errors, setErrors] = useState<BookingFieldErrors>({})
  const [screenshot, setScreenshot] = useState<File | null>(null)
  const [screenshotError, setScreenshotError] = useState<string | undefined>()
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(0)
  const [problem, setProblem] = useState<BookingProblemInfo | null>(null)
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const [bookingId, setBookingId] = useState<string | number | null>(null)

  useEffect(() => {
    setCategory(categoryFromUrl)
  }, [categoryFromUrl])

  useEffect(() => {
    if (!category) {
      setStep(1)
      return
    }
    setDetails((prev) =>
      prev.event_category === category
        ? prev
        : (readBookingDraft(category)?.details ?? emptyBookingDetails(category)),
    )
  }, [category])

  useEffect(() => {
    if (bookingId !== null) clearBookingDraft()
    else if (category && details.event_category === category) {
      saveBookingDraft({ details, step })
    }
  }, [bookingId, category, details, step])

  const title = getBookingTitle(category)
  const seoPath = category ? `${ROUTES.book}?category=${category}` : ROUTES.book
  const seo = buildSeo({
    title:
      category === 'corporate'
        ? 'Book Corporate Team Games in Ahmedabad'
        : 'Book Event Games in Ahmedabad',
    description:
      category === 'corporate'
        ? 'Book facilitator-led corporate team games with The Game Hour in Ahmedabad. Share your event details and pay the advance online.'
        : 'Book facilitator-led games for a birthday, wedding, corporate or social event in Ahmedabad. Choose your event type, share the details and pay the advance online.',
    canonical: `${SITE.url}${seoPath}`,
  })

  const selectCategory = (next: EventCategory) => {
    trackEvent('booking_start', { event_category: next })
    setCategory(next)
    navigate({ pathname: ROUTES.book, search: bookingSearch(next) })
    const saved = readBookingDraft(next)
    setDetails(
      (prev) =>
        saved?.details ??
        (prev.event_category === next ? prev : emptyBookingDetails(next)),
    )
    setRestored(saved !== null)
    setErrors({})
    setStep(saved?.step ?? 1)
    setBookingId(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const clearCategory = () => {
    setCategory(null)
    navigate(ROUTES.book)
    setStep(1)
    setErrors({})
    setScreenshot(null)
    setScreenshotError(undefined)
    setProblem(null)
    setToast(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const startOver = () => {
    if (!category) return
    clearBookingDraft()
    setDetails(emptyBookingDetails(category))
    setRestored(false)
    setErrors({})
    setScreenshot(null)
    setScreenshotError(undefined)
    setProblem(null)
    setStep(1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goNext = () => {
    if (!category) return
    const nextErrors = validateDetails(details, category)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      const firstKey = Object.keys(nextErrors)[0]
      document.getElementById(firstKey)?.focus()
      return
    }
    trackEvent('booking_details_done', { event_category: category })
    setStep(2)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /** The full message goes on the page; on a phone it also pops up at the top right. */
  const showProblem = (next: Omit<BookingProblemInfo, 'id'>, toastText?: string) => {
    const id = Date.now()
    setProblem({ ...next, id })
    if (window.matchMedia('(max-width: 767px)').matches) {
      setToast({ id, message: toastText ?? next.message })
    }
  }

  const handleSubmit = async () => {
    if (!category) return
    setProblem(null)
    setToast(null)
    if (!screenshot) {
      // One message, beside the button that fixes it.
      setScreenshotError('Add your payment screenshot first.')
      document
        .getElementById('payment_screenshot')
        ?.parentElement?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setScreenshotError(undefined)
    setSubmitting(true)
    setSent(0)
    const submitted = { ...details, event_category: category }
    try {
      const result = await submitBooking(
        submitted,
        await shrinkImage(screenshot),
        setSent,
      )
      if (!result.ok) {
        const fields = result.fields ?? {}
        const detailFields = Object.keys(fields).filter(
          (key) => key !== 'payment_screenshot',
        )
        if (detailFields.length > 0) {
          // The server did not accept something from the first step: take them back to it.
          const shown: BookingFieldErrors = {}
          detailFields.forEach((key) => {
            shown[key as keyof BookingFieldErrors] = fields[key]
          })
          setErrors(shown)
          setStep(1)
          if (window.matchMedia('(max-width: 767px)').matches) {
            setToast({
              id: Date.now(),
              message: 'Please check the highlighted details and submit again.',
            })
          }
          window.setTimeout(() => {
            const field = document.getElementById(detailFields[0])
            field?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            field?.focus({ preventScroll: true })
          }, 60)
          return
        }
        if (fields.payment_screenshot) {
          setScreenshotError(fields.payment_screenshot)
          // Their file was the problem, and the message under it already says why.
          if (!result.support) {
            document
              .getElementById('payment_screenshot')
              ?.parentElement?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            return
          }
        }
        showProblem(
          {
            message: result.error,
            ref: result.ref || undefined,
            support: result.support,
            whatsappHref: result.support
              ? supportWhatsAppUrl(submitted, {
                  ref: result.ref,
                  message: result.error,
                })
              : undefined,
          },
          result.support
            ? `Your booking was not saved.${result.ref ? ` Reference ${result.ref}.` : ''} See below for how to reach us.`
            : result.error,
        )
        return
      }
      trackEvent('generate_lead', {
        lead_source: 'booking_form',
        event_category: category,
      })
      setBookingId(result.bookingId)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      const message =
        'Something went wrong while sending your booking. Please try again.'
      showProblem({
        message,
        support: true,
        whatsappHref: supportWhatsAppUrl(submitted, { message }),
      })
    } finally {
      setSubmitting(false)
    }
  }

  const indicatorStep = bookingId !== null ? 3 : !category ? 1 : step === 1 ? 2 : 3
  const heroSubtitle =
    bookingId !== null
      ? 'We have your details and payment screenshot. Our team will check the advance payment and confirm.'
      : !category
        ? 'Three steps: your event, the details and the advance payment. Your booking is saved after the last one.'
        : category === 'corporate'
          ? 'Tell us about your company event. Next comes the advance payment, and your booking is saved after that.'
          : 'Tell us about your celebration. Next comes the advance payment, and your booking is saved after that.'

  return (
    <>
      <Seo {...seo} />
      {toast ? (
        <ToastNotice
          id={toast.id}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      ) : null}
      <PageTop
        compact
        title={bookingId !== null ? 'Booking submitted' : title}
        text={heroSubtitle}
      />

      <section className="g-wrap py-12 md:py-16">
        <div className="mx-auto w-full min-w-0 max-w-3xl pb-8">
          {bookingId !== null && category ? (
            <BookingSuccess bookingId={bookingId} category={category} />
          ) : (
            <>
              <StepIndicator current={indicatorStep} labels={STEP_LABELS} />
              {restored && category ? (
                <p className="mt-6 rounded-box bg-base-200 px-4 py-3 text-center text-sm">
                  We kept the details you typed earlier on this device.{' '}
                  <button
                    type="button"
                    className="link font-semibold"
                    disabled={submitting}
                    onClick={startOver}
                  >
                    Start over
                  </button>
                </p>
              ) : null}
              <div className="mt-8">
                {!category ? (
                  <BookingCategoryStep onSelect={selectCategory} />
                ) : step === 1 ? (
                  <BookingDetailsForm
                    category={category}
                    details={details}
                    errors={errors}
                    onChange={setDetails}
                    onErrorsChange={setErrors}
                    onNext={goNext}
                    onChangeCategory={clearCategory}
                  />
                ) : (
                  <BookingPaymentStep
                    screenshot={screenshot}
                    error={screenshotError}
                    submitting={submitting}
                    sent={sent}
                    problem={problem}
                    onScreenshotChange={(file) => {
                      setScreenshot(file)
                      setScreenshotError(undefined)
                    }}
                    onPrevious={() => {
                      setStep(1)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    onSubmit={() => void handleSubmit()}
                  />
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  )
}
