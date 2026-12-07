/** The public coach registration form. The server (cms/includes/ops-coaches.php) checks everything again. */

export type CoachRegistration = {
  email: string
  name: string
  address: string
  phone: string
  date_of_birth: string
  qualification: string
  employment_status: string
  previous_company: string
  previous_post: string
  has_vehicle: string
  willing_to_travel: string
  agreed: boolean
  /** Hidden from people; only bots fill it in. */
  website: string
}

export type CoachErrors = Partial<Record<keyof CoachRegistration | 'resume', string>>

export const EMPTY_COACH: CoachRegistration = {
  email: '',
  name: '',
  address: '',
  phone: '',
  date_of_birth: '',
  qualification: '',
  employment_status: '',
  previous_company: '',
  previous_post: '',
  has_vehicle: '',
  willing_to_travel: '',
  agreed: false,
  website: '',
}

export const MAX_RESUME_BYTES = 5 * 1024 * 1024

/** Education choices. Anything else is typed under "Other". */
export const QUALIFICATIONS: string[] = [
  '10th Pass',
  '12th Pass',
  'Diploma',
  'B.A',
  'B.Com',
  'B.Sc',
  'BBA',
  'BCA',
  'B.E / B.Tech',
  'B.Voc',
  'B.P.Ed',
  'M.A',
  'M.Com',
  'M.Sc',
  'MBA',
  'MCA',
  'M.P.Ed',
  'Graduate',
]

function ageOn(dob: string, today: Date): number {
  const [year, month, day] = dob.split('-').map(Number)
  const age = today.getFullYear() - year
  const before =
    today.getMonth() + 1 < month ||
    (today.getMonth() + 1 === month && today.getDate() < day)
  return before ? age - 1 : age
}

export function validateCoach(
  form: CoachRegistration,
  resume: File | null,
): CoachErrors {
  const errors: CoachErrors = {}
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }
  if (!form.name.trim()) errors.name = 'Enter your full name.'
  if (!form.address.trim()) errors.address = 'Enter your address.'
  const digits = form.phone.replace(/\D+/g, '')
  if (digits.length < 10 || digits.length > 15)
    errors.phone = 'Enter a 10 digit mobile number.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date_of_birth)) {
    errors.date_of_birth = 'Enter your date of birth.'
  } else {
    const age = ageOn(form.date_of_birth, new Date())
    if (age < 14 || age > 90) errors.date_of_birth = 'Check your date of birth.'
  }
  if (!form.qualification.trim())
    errors.qualification = 'Enter your education qualification.'
  if (!form.employment_status)
    errors.employment_status = 'Choose your employment status.'
  if (!form.has_vehicle) errors.has_vehicle = 'Choose Yes or No.'
  if (!form.willing_to_travel) errors.willing_to_travel = 'Choose Yes or No.'
  if (resume && resume.size > MAX_RESUME_BYTES) {
    errors.resume = 'That file is too large. The limit is 5 MB.'
  }
  if (!form.agreed) errors.agreed = 'You need to agree to the terms to register.'
  return errors
}

export async function submitCoachRegistration(
  form: CoachRegistration,
  resume: File | null,
): Promise<{ ok: true } | { ok: false; error: string; fieldErrors?: CoachErrors }> {
  try {
    const body = new FormData()
    body.set('payload', JSON.stringify(form))
    if (resume) body.set('resume', resume)
    const res = await fetch('/cms/api/coach/register.php', { method: 'POST', body })
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean
      error?: string
      errors?: CoachErrors
    }
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        error: data.error ?? 'Could not send your registration. Please try again.',
        fieldErrors: data.errors,
      }
    }
    return { ok: true }
  } catch {
    return {
      ok: false,
      error: 'Could not reach the server. Check your connection and try again.',
    }
  }
}
