import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Seo } from '@/components/Seo'
import { PageHero } from '@/components/PageHero'
import { Section } from '@/components/Section'
import { StepIndicator, ToastNotice } from '@/components/booking'
import {
  BookingCategoryStep,
  BookingDetailsForm,
  BookingPaymentStep,
  BookingSuccess,
  type BookingProblemInfo,
} from '@/sections/booking'
import { getBookingTitle, submitBooking } from '@/lib/booking/api'
import { supportWhatsAppUrl } from '@/lib/booking/support'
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
  const [step, setStep] = useState<1 | 2>(1)
  const [details, setDetails] = useState<BookingDetails>(() =>
    emptyBookingDetails(categoryFromUrl ?? 'social'),
  )
  const [errors, setErrors] = useState<BookingFieldErrors>({})
  const [screenshot, setScreenshot] = useState<File | null>(null)
  const [screenshotError, setScreenshotError] = useState<string | undefined>()
  const [submitting, setSubmitting] = useState(false)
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
      prev.event_category === category ? prev : emptyBookingDetails(category),
    )
  }, [category])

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
    setCategory(next)
    navigate({ pathname: ROUTES.book, search: bookingSearch(next) })
    setDetails((prev) =>
      prev.event_category === next ? prev : emptyBookingDetails(next),
    )
    setErrors({})
    setStep(1)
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

  const goNext = () => {
    if (!category) return
    const nextErrors = validateDetails(details, category)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      const firstKey = Object.keys(nextErrors)[0]
      document.getElementById(firstKey)?.focus()
      return
    }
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
      const message =
        'Attach a payment screenshot to submit. Your booking is not saved yet.'
      setScreenshotError(message)
      showProblem({ message, support: false })
      return
    }
    setScreenshotError(undefined)
    setSubmitting(true)
    const submitted = { ...details, event_category: category }
    try {
      const result = await submitBooking(submitted, screenshot)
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
        if (fields.payment_screenshot) setScreenshotError(fields.payment_screenshot)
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
      ? 'We have your details and payment screenshot. Our team will confirm after verifying the advance payment.'
      : !category
        ? 'Start by choosing a social celebration or a corporate event. Then complete details and advance payment — we only save the booking after that.'
        : category === 'corporate'
          ? 'Share your company event details. Next you’ll complete the advance payment with a screenshot — we only save the booking after that.'
          : 'Tell us about your celebration. Next you’ll complete the advance payment with a screenshot — we only save the booking after that.'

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
      <PageHero
        title={bookingId !== null ? 'Booking submitted' : title}
        subtitle={heroSubtitle}
        badge={
          category === 'corporate'
            ? 'Corporate booking'
            : category === 'social'
              ? 'Social booking'
              : 'Book your event'
        }
        containerWidth="wide"
      />

      <Section tone="default" padding="sm" profile="marketing">
        <div className="mx-auto w-full min-w-0 max-w-3xl pb-8">
          {bookingId !== null && category ? (
            <BookingSuccess bookingId={bookingId} category={category} />
          ) : (
            <>
              <StepIndicator current={indicatorStep} labels={STEP_LABELS} />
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
      </Section>
    </>
  )
}
