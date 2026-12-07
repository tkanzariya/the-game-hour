import { useState, type FormEvent } from 'react'
import { FileDropzone, SelectField, TextField } from '@/components/booking'
import { Button } from '@/components/Button'
import { PageHero } from '@/components/PageHero'
import { Section } from '@/components/Section'
import { Seo } from '@/components/Seo'
import content from '@/data/content/coach-registration.json'
import { ROUTES } from '@/constants/routes'
import {
  EMPTY_COACH,
  submitCoachRegistration,
  validateCoach,
  type CoachErrors,
  type CoachRegistration,
} from '@/lib/coach'
import { getContactInfo } from '@/lib/content/company'
import { SITE } from '@/utils/constants'
import { buildSeo } from '@/utils/seo'

const YES_NO = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
]

const EMPLOYMENT = [
  { value: 'Employed', label: 'Employed' },
  { value: 'Unemployed', label: 'Unemployed' },
]

const seo = buildSeo({
  title: 'Become a Game Coach in Ahmedabad | The Game Hour',
  description:
    'Register as a freelance game coach with The Game Hour in Ahmedabad. Host birthday, corporate, wedding and festival games after our training and certification.',
  canonical: `${SITE.url}${ROUTES.coachRegistration}`,
})

export default function CoachRegistrationPage() {
  const [form, setForm] = useState<CoachRegistration>(EMPTY_COACH)
  const [resume, setResume] = useState<File | null>(null)
  const [errors, setErrors] = useState<CoachErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)
  const contact = getContactInfo()

  const patch = <K extends keyof CoachRegistration>(
    key: K,
    value: CoachRegistration[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      if (!current[key]) return current
      const rest = { ...current }
      delete rest[key]
      return rest
    })
  }

  const showFirstError = (found: CoachErrors) => {
    const first = Object.keys(found)[0]
    if (first) document.getElementById(first)?.focus()
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (sending) return
    setFormError(null)
    const found = validateCoach(form, resume)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFormError('Check the highlighted fields.')
      showFirstError(found)
      return
    }
    setSending(true)
    const result = await submitCoachRegistration(form, resume)
    setSending(false)
    if (!result.ok) {
      setErrors(result.fieldErrors ?? {})
      setFormError(result.error)
      return
    }
    setDone(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <Seo {...seo} />
      <PageHero
        title={done ? content.success.title : content.title}
        subtitle={done ? undefined : content.intro}
        badge={content.eyebrow}
        containerWidth="wide"
      />

      <Section tone="default" padding="sm" profile="marketing">
        <div className="mx-auto w-full max-w-2xl min-w-0 pb-8">
          {done ? (
            <div className="card card-border bg-base-100" role="status">
              <div className="card-body items-start gap-4">
                <p className="text-base leading-relaxed">{content.success.text}</p>
                <div className="flex flex-wrap gap-3">
                  <Button variant="primary" href={ROUTES.home}>
                    Back to home
                  </Button>
                  <a
                    className="btn h-11"
                    href={contact.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp us
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={(e) => void submit(e)}
              className="flex flex-col gap-5"
            >
              <TextField
                id="email"
                label="Email ID"
                required
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="abc@example.com"
                value={form.email}
                error={errors.email}
                onChange={(e) => patch('email', e.target.value)}
              />
              <TextField
                id="name"
                label="Your Full Name"
                required
                autoComplete="name"
                maxLength={120}
                placeholder="Enter full name"
                value={form.name}
                error={errors.name}
                onChange={(e) => patch('name', e.target.value)}
              />
              <TextField
                id="address"
                label="Address"
                required
                autoComplete="street-address"
                maxLength={500}
                placeholder="Gota, Ahmedabad"
                value={form.address}
                error={errors.address}
                onChange={(e) => patch('address', e.target.value)}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  id="phone"
                  label="Contact No."
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="10 digit mobile number"
                  value={form.phone}
                  error={errors.phone}
                  onChange={(e) => patch('phone', e.target.value)}
                />
                <TextField
                  id="date_of_birth"
                  label="Date of Birth"
                  required
                  type="date"
                  autoComplete="bday"
                  value={form.date_of_birth}
                  error={errors.date_of_birth}
                  onChange={(e) => patch('date_of_birth', e.target.value)}
                />
              </div>
              <TextField
                id="qualification"
                label="Education Qualification"
                required
                maxLength={255}
                placeholder="Bachelor of Arts"
                value={form.qualification}
                error={errors.qualification}
                onChange={(e) => patch('qualification', e.target.value)}
              />
              <SelectField
                id="employment_status"
                label="Employment Status"
                required
                placeholder="Are you currently employed elsewhere?"
                options={EMPLOYMENT}
                value={form.employment_status}
                error={errors.employment_status}
                onChange={(e) => patch('employment_status', e.target.value)}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  id="previous_company"
                  label="Previous Company (optional)"
                  maxLength={255}
                  placeholder="Current or previous company"
                  value={form.previous_company}
                  error={errors.previous_company}
                  onChange={(e) => patch('previous_company', e.target.value)}
                />
                <TextField
                  id="previous_post"
                  label="Current/Previous Post (optional)"
                  maxLength={255}
                  placeholder="Current or previous job post"
                  value={form.previous_post}
                  error={errors.previous_post}
                  onChange={(e) => patch('previous_post', e.target.value)}
                />
              </div>
              <SelectField
                id="has_vehicle"
                label="Do you have a vehicle?"
                required
                placeholder="Choose Yes or No"
                options={YES_NO}
                value={form.has_vehicle}
                error={errors.has_vehicle}
                onChange={(e) => patch('has_vehicle', e.target.value)}
              />
              <SelectField
                id="willing_to_travel"
                label="Are you comfortable travelling to another city for an event?"
                required
                placeholder="Choose Yes or No"
                options={YES_NO}
                value={form.willing_to_travel}
                error={errors.willing_to_travel}
                onChange={(e) => patch('willing_to_travel', e.target.value)}
              />
              <FileDropzone
                id="resume"
                label="Resume (optional)"
                accept=".pdf,.doc,.docx,image/jpeg,image/png"
                hint="PDF, Word, JPG or PNG, up to 5 MB. Tap Choose file or drop it here."
                file={resume}
                error={errors.resume}
                onChange={(file) => {
                  setResume(file)
                  setErrors((current) => ({ ...current, resume: undefined }))
                }}
              />

              <section
                aria-labelledby="agreement-title"
                className="rounded-box bg-accent-light p-4 sm:p-5"
              >
                <h2 id="agreement-title" className="font-heading text-lg font-semibold">
                  {content.agreementTitle}
                </h2>
                <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed">
                  {content.agreement.map((item) => (
                    <li key={item.title}>
                      <strong>{item.title}:</strong> {item.text}
                    </li>
                  ))}
                </ul>
                <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm font-semibold">
                  <input
                    id="agreed"
                    type="checkbox"
                    className="checkbox checkbox-primary mt-0.5"
                    checked={form.agreed}
                    aria-invalid={Boolean(errors.agreed)}
                    onChange={(e) => patch('agreed', e.target.checked)}
                  />
                  <span>{content.agreeLabel}</span>
                </label>
                {errors.agreed ? (
                  <p role="alert" className="text-error mt-2 text-sm">
                    {errors.agreed}
                  </p>
                ) : null}
              </section>

              {/* Left empty by people; bots tend to fill every field. */}
              <div aria-hidden className="hidden">
                <label>
                  Website
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(e) => patch('website', e.target.value)}
                  />
                </label>
              </div>

              {formError ? (
                <div role="alert" className="alert alert-error">
                  <span>{formError}</span>
                </div>
              ) : null}

              <button
                type="submit"
                className="btn btn-primary h-12 text-base"
                disabled={sending}
              >
                {sending ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : null}
                Submit Registration
              </button>
            </form>
          )}
        </div>
      </Section>
    </>
  )
}
